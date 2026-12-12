"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, InboxIcon, MailIcon, SearchIcon } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useApiMutation, useApiQuery } from "@/lib/query/hooks";
import { showApiErrorToast, showApiSuccessToast } from "@/lib/toast/notify";
import { cn } from "@/lib/utils";
import {
  AdminPageHeader,
  EmptyState,
  Field,
  Panel,
  PlanBadge,
  RefreshButton,
  SegmentedFilter,
  SkeletonRows,
  StatusDot,
  TimeAgo,
  formatDateTime,
  tone,
} from "./admin/admin-ui";

const supportTicketStatusSchema = z.enum(["open", "in_progress", "resolved"]);

const supportTicketSchema = z.object({
  id: z.string(),
  contactName: z.string(),
  contactEmail: z.string(),
  category: z.string(),
  subject: z.string(),
  message: z.string(),
  status: supportTicketStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  user: z
    .object({
      id: z.string(),
      email: z.string(),
      name: z.string(),
      plan: z.enum(["basic", "premium"]),
    })
    .nullable(),
});

const supportTicketsSchema = z.array(supportTicketSchema);

const updateStatusResponseSchema = z.object({
  id: z.string(),
  status: supportTicketStatusSchema,
  updatedAt: z.string(),
});

type SupportTicketStatus = z.infer<typeof supportTicketStatusSchema>;

const statusMeta: Record<SupportTicketStatus, { label: string; color: string }> = {
  open: { label: "Açık", color: tone.warning },
  in_progress: { label: "İşlemde", color: tone.info },
  resolved: { label: "Çözüldü", color: tone.success },
};

const STATUSES = ["open", "in_progress", "resolved"] as const;

const CATEGORY_LABELS: Record<string, string> = {
  account: "Hesap",
  billing: "Ödeme",
  bug: "Hata",
  feedback: "Geri bildirim",
  general: "Genel",
};

export const useSupportTicketsQuery = () =>
  useApiQuery({
    queryKey: ["admin", "support-tickets"],
    request: { method: "GET", url: "/admin/support-tickets" },
    schema: supportTicketsSchema,
    options: { meta: { errorMessage: "Destek talepleri alınamadı." } },
  });

export function AdminSupportTickets() {
  const queryClient = useQueryClient();
  const ticketsQuery = useSupportTicketsQuery();
  const [filter, setFilter] = useState<"all" | SupportTicketStatus>("open");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data]);
  const countBy = (status: SupportTicketStatus) => tickets.filter((ticket) => ticket.status === status).length;

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return tickets.filter(
      (ticket) =>
        (filter === "all" || ticket.status === filter) &&
        (!query ||
          [ticket.subject, ticket.message, ticket.contactName, ticket.contactEmail]
            .join(" ")
            .toLocaleLowerCase("tr")
            .includes(query))
    );
  }, [tickets, filter, search]);

  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? visible[0] ?? null;

  const updateStatusMutation = useApiMutation({
    schema: updateStatusResponseSchema,
    request: ({ ticketId, status }: { ticketId: string; status: SupportTicketStatus }) => ({
      method: "PATCH",
      url: `/admin/support-tickets/${ticketId}/status`,
      data: { status },
    }),
    options: {
      onSuccess: async (response) => {
        // Keep the ticket open even when its new status moves it out of the current filter.
        setSelectedId(response.id);
        showApiSuccessToast(response, `Talep "${statusMeta[response.status].label}" olarak işaretlendi.`);
        await queryClient.invalidateQueries({ queryKey: ["admin", "support-tickets"] });
      },
      onError: (error) => showApiErrorToast(error, "Talep durumu güncellenemedi"),
    },
  });

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title="Destek"
        description="Uygulamadan ve siteden gelen talepler. Bir talebi seçip oku, durumunu buradan değiştir."
        actions={<RefreshButton onClick={() => ticketsQuery.refetch()} fetching={ticketsQuery.isFetching} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedFilter
          label="Durum"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tümü", count: tickets.length },
            ...STATUSES.map((status) => ({
              value: status,
              label: statusMeta[status].label,
              count: countBy(status),
              dot: statusMeta[status].color,
            })),
          ]}
        />
        <InputGroup className="h-10 w-full max-w-[300px] rounded-full">
          <InputGroupAddon>
            <SearchIcon className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Konu, gönderen veya mesaj ara"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(340px,420px)_1fr]">
        <Panel className="overflow-hidden">
          {ticketsQuery.isLoading ? (
            <SkeletonRows rows={7} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={InboxIcon}
              title={tickets.length === 0 ? "Henüz talep yok" : "Bu filtrede talep yok"}
              description={
                tickets.length === 0
                  ? "Kullanıcılar uygulamadaki Destek ekranından ya da sitedeki formdan yazdığında burada görünür."
                  : "Başka bir durum seç ya da aramayı temizle."
              }
            />
          ) : (
            <ul className="max-h-[calc(100dvh-300px)] divide-y divide-[var(--admin-hairline)] overflow-y-auto">
              {visible.map((ticket) => {
                const isSelected = ticket.id === selected?.id;
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(ticket.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className={cn(
                        "w-full px-5 py-4 text-left transition-colors duration-150",
                        isSelected ? "bg-[var(--admin-fill-active)]" : "hover:bg-[var(--admin-fill-hover)]"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: statusMeta[ticket.status].color }} />
                        <p className="min-w-0 flex-1 truncate text-[14px] font-medium">{ticket.subject}</p>
                        <TimeAgo value={ticket.createdAt} className="shrink-0 text-[12px] text-muted-foreground" />
                      </div>
                      <p className="mt-1 truncate pl-[18px] text-[13px] text-muted-foreground">
                        {ticket.contactName} · {ticket.message}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="min-h-[420px]">
          {selected ? (
            <article key={selected.id} className="admin-enter-side flex h-full flex-col">
              <div className="space-y-4 border-b border-[var(--admin-hairline)] px-7 pt-6 pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusDot color={statusMeta[selected.status].color} label={statusMeta[selected.status].label} />
                  <span className="text-[13px] text-muted-foreground">{CATEGORY_LABELS[selected.category] ?? selected.category}</span>
                  <span className="text-[13px] text-muted-foreground">{formatDateTime(selected.createdAt)}</span>
                </div>
                <h2 className="text-[22px] leading-snug font-semibold tracking-[-0.02em]">{selected.subject}</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Gönderen">
                    <p>{selected.contactName}</p>
                    <a
                      href={`mailto:${selected.contactEmail}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                      className="text-[13px] text-[#c38eff] underline-offset-4 hover:underline"
                    >
                      {selected.contactEmail}
                    </a>
                  </Field>
                  <Field label="Hesap">
                    {selected.user ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{selected.user.name}</span>
                        <PlanBadge plan={selected.user.plan} />
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Hesapsız, siteden gönderildi</span>
                    )}
                  </Field>
                </div>
              </div>

              <p className="flex-1 px-7 py-6 text-[15px] leading-[1.7] whitespace-pre-wrap">{selected.message}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--admin-hairline)] px-7 py-4">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Durumu değiştir">
                  {STATUSES.map((status) => {
                    const isCurrent = selected.status === status;
                    return (
                      <Button
                        key={status}
                        size="sm"
                        variant={isCurrent ? "secondary" : "ghost"}
                        className="rounded-full"
                        aria-pressed={isCurrent}
                        disabled={updateStatusMutation.isPending}
                        onClick={() => {
                          if (!isCurrent) updateStatusMutation.mutate({ ticketId: selected.id, status });
                        }}
                      >
                        {isCurrent ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <span className="size-1.5 rounded-full" style={{ background: statusMeta[status].color }} />
                        )}
                        {statusMeta[status].label}
                      </Button>
                    );
                  })}
                </div>
                <Button size="sm" className="rounded-full" asChild>
                  <a href={`mailto:${selected.contactEmail}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}>
                    <MailIcon className="size-3.5" />
                    E-postayla yanıtla
                  </a>
                </Button>
              </div>
            </article>
          ) : (
            <EmptyState
              icon={MailIcon}
              title="Bir talep seç"
              description="Soldaki listeden bir talep seçtiğinde mesajın tamamı ve gönderenin hesabı burada açılır."
              className="h-full"
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
