"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ImageIcon, MessagesSquareIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react";
import { z } from "zod";
import { useApiQuery } from "@/lib/query/hooks";
import { cn } from "@/lib/utils";
import {
  AdminPageHeader,
  EmptyState,
  Panel,
  PlanBadge,
  RefreshButton,
  SkeletonRows,
  TimeAgo,
  formatDateTime,
  formatNumber,
} from "./admin/admin-ui";

const trainingUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  plan: z.enum(["basic", "premium"]),
  preferredLanguage: z.string(),
  grantedAt: z.string(),
  conversationCount: z.number(),
  messageCount: z.number(),
});

const conversationsSchema = z.object({
  userId: z.string(),
  grantedAt: z.string(),
  conversations: z.array(
    z.object({
      id: z.string(),
      title: z.string().nullable(),
      mode: z.string(),
      relation: z.string().nullable(),
      createdAt: z.string(),
      updatedAt: z.string(),
      messages: z.array(
        z.object({
          id: z.string(),
          role: z.string(),
          content: z.string(),
          hasImage: z.boolean(),
          createdAt: z.string(),
        })
      ),
    })
  ),
});

const MODE_LABELS: Record<string, string> = {
  HELP_ME_REPLY: "Yanıt yardımı",
  SITUATION_ANALYSIS: "Durum analizi",
  RESOLUTION_PATH: "Çözüm yolu",
};

const modeLabel = (mode: string) => MODE_LABELS[mode] ?? mode.toLowerCase().replaceAll("_", " ");

export const useTrainingUsersQuery = () =>
  useApiQuery({
    queryKey: ["admin", "training-users"],
    request: { method: "GET", url: "/admin/training-users" },
    schema: z.array(trainingUserSchema),
    options: { meta: { errorMessage: "Onay veren kullanıcılar alınamadı." } },
  });

/**
 * Conversations of users who opted in to model training. The API returns only
 * messages written since the user's permission, and nothing once it is withdrawn.
 */
export function AdminTrainingChats() {
  const queryClient = useQueryClient();
  const usersQuery = useTrainingUsersQuery();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  const users = usersQuery.data ?? [];
  const activeUser = users.find((user) => user.id === selectedUserId) ?? users[0] ?? null;

  const conversationsQuery = useApiQuery({
    queryKey: ["admin", "training-users", activeUser?.id, "conversations"],
    request: { method: "GET", url: `/admin/training-users/${activeUser?.id}/conversations` },
    schema: conversationsSchema,
    options: {
      enabled: Boolean(activeUser),
      meta: { errorMessage: "Sohbetler alınamadı. Kullanıcı onayını geri çekmiş olabilir." },
    },
  });

  const conversations = conversationsQuery.data?.conversations ?? [];
  const activeConversation =
    conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0] ?? null;

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title="Eğitim sohbetleri"
        description="Yalnızca model eğitimine onay veren kullanıcılar ve onay verdikleri andan sonra uygulamada yazılan mesajlar. Onayını geri çeken kullanıcı listeden hemen düşer; WhatsApp içe aktarımları hiç görünmez."
        actions={
          <RefreshButton
            onClick={() => void queryClient.invalidateQueries({ queryKey: ["admin", "training-users"] })}
            fetching={usersQuery.isFetching || conversationsQuery.isFetching}
          />
        }
      />

      <div className="grid gap-5 xl:grid-cols-[300px_280px_1fr]">
        <Panel className="overflow-hidden">
          <p className="border-b border-[var(--admin-hairline)] px-5 py-3.5 text-[13px] text-muted-foreground">
            Onay veren <span className="admin-num text-foreground">{formatNumber(users.length)}</span> kullanıcı
          </p>
          {usersQuery.isLoading ? (
            <SkeletonRows rows={5} />
          ) : users.length === 0 ? (
            <EmptyState
              icon={ShieldCheckIcon}
              title="Henüz onay yok"
              description="Kullanıcılar onay ekranında ya da Ayarlar'da katkıyı açtığında burada listelenir."
            />
          ) : (
            <ul className="max-h-[calc(100dvh-280px)] overflow-y-auto py-1.5">
              {users.map((user) => {
                const selected = user.id === activeUser?.id;
                return (
                  <li key={user.id} className="px-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUserId(user.id);
                        setSelectedConversationId(null);
                      }}
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "w-full rounded-[14px] px-3.5 py-3 text-left transition-colors duration-150",
                        selected ? "bg-[var(--admin-fill-active)]" : "hover:bg-[var(--admin-fill-hover)]"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate text-[14px] font-medium">{user.name}</p>
                        <PlanBadge plan={user.plan} />
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{user.email}</p>
                      <p className="admin-num mt-1.5 text-[12px] text-muted-foreground">
                        {formatNumber(user.conversationCount)} konuşma · {formatNumber(user.messageCount)} mesaj ·{" "}
                        <TimeAgo value={user.grantedAt} />
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="overflow-hidden">
          <p className="border-b border-[var(--admin-hairline)] px-5 py-3.5 text-[13px] text-muted-foreground">
            Konuşmalar
          </p>
          {!activeUser ? null : conversationsQuery.isLoading ? (
            <SkeletonRows rows={4} />
          ) : conversationsQuery.isError ? (
            <EmptyState
              icon={ShieldCheckIcon}
              title="Gösterilemiyor"
              description="Bu kullanıcı onayını geri çekmiş olabilir. Listeyi yenile."
            />
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={MessagesSquareIcon}
              title="Onaydan sonra mesaj yok"
              description="Kullanıcı onay verdikten sonra uygulamada yazdığında konuşmaları burada görünür."
            />
          ) : (
            <ul key={activeUser.id} className="admin-enter-side max-h-[calc(100dvh-280px)] overflow-y-auto py-1.5">
              {conversations.map((conversation) => {
                const selected = conversation.id === activeConversation?.id;
                return (
                  <li key={conversation.id} className="px-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedConversationId(conversation.id)}
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "w-full rounded-[14px] px-3.5 py-3 text-left transition-colors duration-150",
                        selected ? "bg-[var(--admin-fill-active)]" : "hover:bg-[var(--admin-fill-hover)]"
                      )}
                    >
                      <p className="truncate text-[14px] font-medium">{conversation.title || modeLabel(conversation.mode)}</p>
                      <p className="admin-num mt-1 text-[12px] text-muted-foreground">
                        {modeLabel(conversation.mode)} · {formatNumber(conversation.messages.length)} mesaj ·{" "}
                        <TimeAgo value={conversation.updatedAt} />
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="flex min-h-[520px] flex-col overflow-hidden">
          {activeConversation ? (
            <div key={activeConversation.id} className="admin-enter-side flex min-h-0 flex-1 flex-col">
              <div className="border-b border-[var(--admin-hairline)] px-6 py-4">
                <p className="text-[16px] font-semibold tracking-[-0.01em]">
                  {activeConversation.title || modeLabel(activeConversation.mode)}
                </p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {activeUser?.name} · {modeLabel(activeConversation.mode)}
                  {activeConversation.relation ? ` · ${activeConversation.relation}` : ""} ·{" "}
                  {formatDateTime(conversationsQuery.data?.grantedAt)} sonrası
                </p>
              </div>
              <div className="max-h-[calc(100dvh-320px)] flex-1 space-y-4 overflow-y-auto px-6 py-6">
                {activeConversation.messages.map((message) => {
                  const fromUser = message.role === "user";
                  return (
                    <div key={message.id} className={cn("flex gap-3", fromUser ? "flex-row-reverse" : "flex-row")}>
                      <span
                        className={cn(
                          "mt-1 flex size-7 shrink-0 items-center justify-center rounded-full",
                          fromUser ? "bg-white/[0.06]" : "bg-[var(--admin-fill-active)]"
                        )}
                        aria-hidden
                      >
                        {fromUser ? (
                          <UserRoundIcon className="size-3.5 text-muted-foreground" strokeWidth={1.8} />
                        ) : (
                          <span className="text-[10px] font-semibold text-[#d9b8ff]">AI</span>
                        )}
                      </span>
                      <div className={cn("max-w-[78%] space-y-1", fromUser && "items-end text-right")}>
                        <div
                          className={cn(
                            "rounded-[18px] px-4 py-2.5 text-left text-[14px] leading-[1.6] whitespace-pre-wrap",
                            fromUser
                              ? "rounded-tr-[6px] bg-[#7f19e6] text-white"
                              : "rounded-tl-[6px] border border-[var(--admin-hairline)] bg-white/[0.03]"
                          )}
                        >
                          {message.content}
                          {message.hasImage ? (
                            <span className="mt-2 flex items-center gap-1.5 text-[12px] opacity-75">
                              <ImageIcon className="size-3.5" /> Görsel eklendi
                            </span>
                          ) : null}
                        </div>
                        <p className="px-1 text-[11px] text-muted-foreground">
                          <TimeAgo value={message.createdAt} />
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={MessagesSquareIcon}
              title="Bir konuşma seç"
              description="Ortadaki listeden bir konuşma seçtiğinde mesajlar sırayla burada açılır."
              className="flex-1"
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
