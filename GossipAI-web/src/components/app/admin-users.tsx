"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SearchIcon, UsersIcon } from "lucide-react";
import { z } from "zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiMutation, useApiQuery } from "@/lib/query/hooks";
import { showApiErrorToast, showApiSuccessToast } from "@/lib/toast/notify";
import {
  AdminPageHeader,
  EmptyState,
  Panel,
  PlanBadge,
  RefreshButton,
  SegmentedFilter,
  SkeletonRows,
  TimeAgo,
  formatNumber,
  tableStyles,
} from "./admin/admin-ui";

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  plan: z.enum(["basic", "premium"]),
  preferredLanguage: z.string(),
  lastAppActiveAt: z.string().nullable().optional(),
  createdAt: z.string(),
  totalPrompts: z.number(),
  conversationCount: z.number(),
  deviceCount: z.number(),
});

const usersSchema = z.array(userSchema);

const updatePlanResponseSchema = z.object({
  id: z.string(),
  email: z.string(),
  plan: z.enum(["basic", "premium"]),
});

type AdminUser = z.infer<typeof userSchema>;
type Plan = AdminUser["plan"];

export function AdminUsers() {
  const queryClient = useQueryClient();
  const [planFilter, setPlanFilter] = useState<"all" | Plan>("all");
  const [search, setSearch] = useState("");
  const [pendingChange, setPendingChange] = useState<{ user: AdminUser; plan: Plan } | null>(null);

  const usersQuery = useApiQuery({
    queryKey: ["admin", "users"],
    request: { method: "GET", url: "/admin/users" },
    schema: usersSchema,
    options: { meta: { errorMessage: "Kullanıcı listesi alınamadı." } },
  });

  const updatePlanMutation = useApiMutation({
    schema: updatePlanResponseSchema,
    request: ({ userId, plan }: { userId: string; plan: Plan }) => ({
      method: "PATCH",
      url: `/admin/users/${userId}/plan`,
      data: { plan },
    }),
    options: {
      onSuccess: async (response) => {
        showApiSuccessToast(response, `${response.email} artık ${response.plan === "premium" ? "Premium" : "Basic"}.`);
        await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      },
      onError: (error) => showApiErrorToast(error, "Plan güncellenemedi"),
      onSettled: () => setPendingChange(null),
    },
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const premiumCount = users.filter((user) => user.plan === "premium").length;
  const totalPrompts = users.reduce((sum, user) => sum + user.totalPrompts, 0);

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return users.filter(
      (user) =>
        (planFilter === "all" || user.plan === planFilter) &&
        (!query || `${user.name} ${user.email}`.toLocaleLowerCase("tr").includes(query))
    );
  }, [users, planFilter, search]);

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title="Kullanıcılar"
        description={
          usersQuery.data ? (
            <>
              <span className="admin-num text-foreground">{formatNumber(users.length)}</span> kayıtlı kullanıcı, toplam{" "}
              <span className="admin-num text-foreground">{formatNumber(totalPrompts)}</span> istek. Planı değiştirmek
              için satırdaki plana tıkla.
            </>
          ) : (
            "Kayıtlı kullanıcılar, planları ve kullanımları."
          )
        }
        actions={<RefreshButton onClick={() => usersQuery.refetch()} fetching={usersQuery.isFetching} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedFilter
          label="Plan"
          value={planFilter}
          onChange={setPlanFilter}
          options={[
            { value: "all", label: "Tümü", count: users.length },
            { value: "premium", label: "Premium", count: premiumCount, dot: "var(--admin-info)" },
            { value: "basic", label: "Basic", count: users.length - premiumCount },
          ]}
        />
        <InputGroup className="h-10 w-full max-w-[300px] rounded-full">
          <InputGroupAddon>
            <SearchIcon className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Ad veya e-posta ara"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
      </div>

      <Panel className="overflow-hidden">
        {usersQuery.isLoading ? (
          <SkeletonRows rows={8} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title={users.length === 0 ? "Henüz kullanıcı yok" : "Eşleşen kullanıcı yok"}
            description={
              users.length === 0
                ? "Uygulamaya kayıt olan herkes burada listelenir."
                : "Başka bir plan seç ya da aramayı değiştir."
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[var(--admin-hairline)] hover:bg-transparent">
                <TableHead className={tableStyles.head}>Kullanıcı</TableHead>
                <TableHead className={tableStyles.head}>Plan</TableHead>
                <TableHead className={`${tableStyles.head} text-right`}>İstek</TableHead>
                <TableHead className={`${tableStyles.head} text-right`}>Konuşma</TableHead>
                <TableHead className={`${tableStyles.head} text-right`}>Cihaz</TableHead>
                <TableHead className={tableStyles.head}>Dil</TableHead>
                <TableHead className={tableStyles.head}>Son aktif</TableHead>
                <TableHead className={tableStyles.head}>Kayıt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((user) => (
                <TableRow key={user.id} className={tableStyles.row}>
                  <TableCell className={tableStyles.cell}>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-[13px] text-muted-foreground">{user.email}</p>
                  </TableCell>
                  <TableCell className={tableStyles.cell}>
                    <button
                      type="button"
                      className="rounded-full transition-transform duration-150 hover:scale-[1.04] active:scale-[0.97]"
                      aria-label={`${user.email} planını değiştir`}
                      onClick={() =>
                        setPendingChange({ user, plan: user.plan === "premium" ? "basic" : "premium" })
                      }
                    >
                      <PlanBadge plan={user.plan} />
                    </button>
                  </TableCell>
                  <TableCell className={`${tableStyles.cell} admin-num text-right`}>{formatNumber(user.totalPrompts)}</TableCell>
                  <TableCell className={`${tableStyles.cell} admin-num text-right`}>{formatNumber(user.conversationCount)}</TableCell>
                  <TableCell className={`${tableStyles.cell} admin-num text-right`}>{formatNumber(user.deviceCount)}</TableCell>
                  <TableCell className={`${tableStyles.cell} text-muted-foreground uppercase`}>{user.preferredLanguage}</TableCell>
                  <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                    <TimeAgo value={user.lastAppActiveAt} />
                  </TableCell>
                  <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                    <TimeAgo value={user.createdAt} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <AlertDialog open={Boolean(pendingChange)} onOpenChange={(open) => !open && setPendingChange(null)}>
        <AlertDialogContent className="rounded-[22px] border-[var(--admin-hairline)]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingChange?.plan === "premium" ? "Premium'a geçirilsin mi?" : "Basic'e düşürülsün mü?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingChange?.user.email} kullanıcısının planı hemen{" "}
              {pendingChange?.plan === "premium" ? "Premium" : "Basic"} olur. App Store veya Google Play aboneliğine
              dokunulmaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Vazgeç</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              disabled={updatePlanMutation.isPending}
              onClick={() =>
                pendingChange && updatePlanMutation.mutate({ userId: pendingChange.user.id, plan: pendingChange.plan })
              }
            >
              Planı değiştir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
