import { prisma } from "../../lib/prisma";
import { assertAdminAccess } from "../../shared/auth/admin-access";
import { AppError } from "../../shared/errors/app-error";
import { modelTrainingConsentService } from "../auth/model-training-consent.service";
import { translateTexts, translationConfigFromEnv } from "./training-translation";
import type { AuthContextUser } from "../../shared/types/auth";

type SupportTicketStatus = "open" | "in_progress" | "resolved";

/** When the user allowed review; throws once the permission is gone. */
const requireTrainingConsent = async (userId: string) => {
  const grantedAt = await modelTrainingConsentService.activeSince(userId);
  if (!grantedAt) {
    throw new AppError(
      "This user has not allowed their conversations to be reviewed.",
      403,
      undefined,
      "TRAINING_CONSENT_REQUIRED",
      true
    );
  }
  return grantedAt;
};

export const adminService = {
  async listUsers(user: AuthContextUser) {
    assertAdminAccess(user);

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        preferredLanguage: true,
        lastAppActiveAt: true,
        createdAt: true,
        _count: {
          select: {
            conversations: true,
            pushDevices: true,
          },
        },
        dailyUsages: {
          select: { count: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      plan: u.plan,
      preferredLanguage: u.preferredLanguage,
      lastAppActiveAt: u.lastAppActiveAt,
      createdAt: u.createdAt,
      totalPrompts: u.dailyUsages.reduce((acc, d) => acc + d.count, 0),
      conversationCount: u._count.conversations,
      deviceCount: u._count.pushDevices,
    }));
  },

  async listDevices(user: AuthContextUser) {
    assertAdminAccess(user);

    return prisma.pushDevice.findMany({
      select: {
        id: true,
        token: true,
        platform: true,
        appVersion: true,
        deviceLanguage: true,
        notificationsEnabled: true,
        lastSeenAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            email: true,
            plan: true,
          },
        },
      },
      orderBy: { lastSeenAt: "desc" },
      take: 500,
    });
  },

  async listSupportTickets(user: AuthContextUser) {
    assertAdminAccess(user);

    return prisma.supportTicket.findMany({
      select: {
        id: true,
        contactName: true,
        contactEmail: true,
        category: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            plan: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
  },

  async updateSupportTicketStatus(
    user: AuthContextUser,
    ticketId: string,
    status: SupportTicketStatus
  ) {
    assertAdminAccess(user);

    return prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });
  },

  async updateUserPlan(adminUser: AuthContextUser, userId: string, plan: "basic" | "premium") {
    assertAdminAccess(adminUser);

    const user = await prisma.user.update({
      where: { id: userId },
      data: { plan },
      select: { id: true, email: true, plan: true },
    });

    return user;
  },

  /**
   * Users who currently allow their in-app conversations to be reviewed and used
   * for model training. Counts only cover messages written since that permission.
   */
  async listTrainingUsers(adminUser: AuthContextUser) {
    assertAdminAccess(adminUser);

    const grants = await modelTrainingConsentService.listActive();
    if (grants.length === 0) return [];

    const users = await prisma.user.findMany({
      where: { id: { in: grants.map((grant) => grant.userId) } },
      select: { id: true, name: true, email: true, plan: true, preferredLanguage: true },
    });
    const usersById = new Map(users.map((u) => [u.id, u]));

    const rows = await Promise.all(
      grants.map(async ({ userId, grantedAt }) => {
        const user = usersById.get(userId);
        if (!user) return null;
        const [conversationCount, messageCount] = await Promise.all([
          prisma.conversation.count({ where: { userId, messages: { some: { createdAt: { gte: grantedAt } } } } }),
          prisma.message.count({ where: { conversation: { userId }, createdAt: { gte: grantedAt } } }),
        ]);
        return { ...user, grantedAt, conversationCount, messageCount };
      })
    );

    return rows
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => b.grantedAt.getTime() - a.grantedAt.getTime());
  },

  /**
   * One consenting user's in-app conversations, limited to messages written while
   * the permission was on. Withdrawn permission hides everything immediately.
   * Imported WhatsApp chats live elsewhere and are never returned.
   */
  async getTrainingConversations(adminUser: AuthContextUser, userId: string) {
    assertAdminAccess(adminUser);

    const grantedAt = await requireTrainingConsent(userId);

    console.info(`[admin] ${adminUser.email} opened training conversations of user ${userId}`);

    const since = { createdAt: { gte: grantedAt } };
    const conversations = await prisma.conversation.findMany({
      where: { userId, messages: { some: since } },
      select: {
        id: true,
        title: true,
        mode: true,
        relation: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          where: since,
          select: { id: true, role: true, content: true, contentRedacted: true, imageFileId: true, createdAt: true },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: 500,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    return {
      userId,
      grantedAt,
      conversations: conversations.map(({ messages, ...conversation }) => ({
        ...conversation,
        messages: messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.contentRedacted ?? message.content ?? "",
          hasImage: Boolean(message.imageFileId),
          createdAt: message.createdAt,
        })),
      })),
    };
  },

  /**
   * Translates messages of one consenting user for review. Only messages that the
   * training view itself would show are sent to Cloudflare; others are ignored.
   */
  async translateTrainingMessages(adminUser: AuthContextUser, userId: string, messageIds: string[], targetLang: string) {
    assertAdminAccess(adminUser);

    const grantedAt = await requireTrainingConsent(userId);
    const config = translationConfigFromEnv();
    if (!config) {
      throw new AppError("Translation is not configured on the server.", 503, undefined, "TRANSLATION_NOT_CONFIGURED");
    }

    const [user, messages] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { preferredLanguage: true } }),
      prisma.message.findMany({
        where: { id: { in: messageIds }, createdAt: { gte: grantedAt }, conversation: { userId } },
        select: { id: true, content: true, contentRedacted: true },
      }),
    ]);

    console.info(`[admin] ${adminUser.email} translated ${messages.length} training messages of user ${userId}`);

    const translated = await translateTexts(
      messages.map((message) => message.contentRedacted ?? message.content ?? ""),
      { sourceLang: user?.preferredLanguage ?? "en", targetLang },
      { config }
    );

    return {
      targetLang,
      translations: messages.map((message, index) => ({ messageId: message.id, text: translated[index] })),
    };
  },
};
