import { SubscriptionPlan } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../shared/errors/app-error";
import { PLAN_DAILY_LIMITS, PLAN_PRICING_USD, PREMIUM_SUBSCRIPTION_DAYS } from "./subscription.constants";

function todayUTC(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Returns the effective plan taking expiry into account without writing to DB. */
function resolveEffectivePlan(plan: SubscriptionPlan, premiumExpiresAt: Date | null): SubscriptionPlan {
  if (plan === SubscriptionPlan.premium) {
    if (premiumExpiresAt && premiumExpiresAt < new Date()) {
      return SubscriptionPlan.basic;
    }
  }
  return plan;
}

const dailyLimitError = (limit: number, used: number, plan: SubscriptionPlan) => new AppError(
  `Gunluk ${limit} prompt limitine ulastiniz. ${plan === "basic" ? "Premium plana yukselerek limiti 100'e cikarabilirsiniz." : "Yarin tekrar deneyebilirsiniz."}`,
  429,
  { dailyLimit: limit, used, plan },
  "DAILY_LIMIT_EXCEEDED",
  true,
);

export const subscriptionService = {
  getPublicPlans() {
    return [
      {
        plan: SubscriptionPlan.basic,
        displayName: "Basic",
        priceUsd: PLAN_PRICING_USD.basic,
        billingInterval: "month" as const,
        dailyPromptLimit: PLAN_DAILY_LIMITS.basic,
      },
      {
        plan: SubscriptionPlan.premium,
        displayName: "Premium",
        priceUsd: PLAN_PRICING_USD.premium,
        billingInterval: "month" as const,
        dailyPromptLimit: PLAN_DAILY_LIMITS.premium,
      },
    ];
  },

  async getUserPlan(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, premiumExpiresAt: true },
    });

    if (!user) {
      throw new AppError("User not found", 404, undefined, "USER_NOT_FOUND");
    }

    return resolveEffectivePlan(user.plan, user.premiumExpiresAt);
  },

  async getDailyUsage(userId: string): Promise<{ count: number; limit: number; remaining: number; plan: SubscriptionPlan; premiumExpiresAt: Date | null }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, premiumExpiresAt: true },
    });

    if (!user) {
      throw new AppError("User not found", 404, undefined, "USER_NOT_FOUND");
    }

    const effectivePlan = resolveEffectivePlan(user.plan, user.premiumExpiresAt);
    const today = todayUTC();
    const limit = PLAN_DAILY_LIMITS[effectivePlan];

    const usage = await prisma.dailyUsage.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    const count = usage?.count ?? 0;

    return {
      count,
      limit,
      remaining: Math.max(0, limit - count),
      plan: effectivePlan,
      premiumExpiresAt: user.premiumExpiresAt,
    };
  },

  async incrementUsage(userId: string): Promise<void> {
    const today = todayUTC();

    await prisma.dailyUsage.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, count: 1 },
      update: { count: { increment: 1 } },
    });
  },

  async checkAndIncrementUsage(userId: string): Promise<{ count: number; limit: number; remaining: number }> {
    const { count, limit, plan } = await this.getDailyUsage(userId);

    if (count >= limit) throw dailyLimitError(limit, count, plan);

    await this.incrementUsage(userId);

    return {
      count: count + 1,
      limit,
      remaining: Math.max(0, limit - count - 1),
    };
  },

  /**
   * Atomically takes one prompt from today's quota, so concurrent calls cannot
   * overrun the limit. Returns the quota day so a failed call can give it back.
   */
  async reserveDailyUsage(userId: string): Promise<{ date: Date }> {
    const { count, limit, plan } = await this.getDailyUsage(userId);
    const date = todayUTC();
    await prisma.dailyUsage.upsert({ where: { userId_date: { userId, date } }, create: { userId, date, count: 0 }, update: {} });
    const reserved = await prisma.dailyUsage.updateMany({ where: { userId, date, count: { lt: limit } }, data: { count: { increment: 1 } } });
    if (!reserved.count) throw dailyLimitError(limit, Math.max(count, limit), plan);
    return { date };
  },

  /** Gives back a prompt taken by reserveDailyUsage when the AI call failed. */
  async releaseDailyUsage(userId: string, date: Date): Promise<void> {
    await prisma.dailyUsage.updateMany({ where: { userId, date, count: { gt: 0 } }, data: { count: { decrement: 1 } } });
  },

  /** Fails with the daily-limit error when nothing is left today, without using a prompt. */
  async assertDailyQuotaRemaining(userId: string): Promise<void> {
    const { count, limit, remaining, plan } = await this.getDailyUsage(userId);
    if (remaining <= 0) throw dailyLimitError(limit, count, plan);
  },

  async upgradePlan(userId: string, plan: SubscriptionPlan) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { plan },
      select: { id: true, plan: true },
    });

    return user;
  },

  /**
   * Activates premium for a user. If expiresAt is provided (from RevenueCat event),
   * uses that; otherwise defaults to PREMIUM_SUBSCRIPTION_DAYS from now.
   */
  async activatePremium(userId: string, expiresAt?: Date | null): Promise<void> {
    const premiumExpiresAt = expiresAt ?? new Date(Date.now() + PREMIUM_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000);

    await prisma.user.updateMany({
      where: { id: userId },
      data: {
        plan: SubscriptionPlan.premium,
        premiumExpiresAt,
      },
    });
  },

  /**
   * Deactivates premium for a user (e.g. expiration, cancellation past period end).
   */
  async deactivatePremium(userId: string): Promise<void> {
    await prisma.user.updateMany({
      where: { id: userId },
      data: {
        plan: SubscriptionPlan.basic,
        premiumExpiresAt: null,
      },
    });
  },

  /**
   * Finds all users whose premiumExpiresAt is in the past and downgrades them.
   * Called by the daily cron job.
   */
  async expireOverduePremiums(): Promise<number> {
    const now = new Date();
    const result = await prisma.user.updateMany({
      where: {
        plan: SubscriptionPlan.premium,
        premiumExpiresAt: { lte: now },
      },
      data: {
        plan: SubscriptionPlan.basic,
        premiumExpiresAt: null,
      },
    });
    return result.count;
  },
};
