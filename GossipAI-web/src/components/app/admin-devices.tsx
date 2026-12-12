"use client";

import { useMemo, useState } from "react";
import { BellOffIcon, BellRingIcon, CopyIcon, SearchIcon, SmartphoneIcon } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiQuery } from "@/lib/query/hooks";
import { showApiErrorToast, showApiSuccessToast } from "@/lib/toast/notify";
import {
  AdminPageHeader,
  EmptyState,
  Field,
  Mono,
  Panel,
  PlanBadge,
  RefreshButton,
  SegmentedFilter,
  SkeletonRows,
  TimeAgo,
  formatDateTime,
  tableStyles,
} from "./admin/admin-ui";

const deviceSchema = z.object({
  id: z.string(),
  token: z.string(),
  platform: z.enum(["ios", "android", "web"]),
  appVersion: z.string().nullable().optional(),
  deviceLanguage: z.string().nullable().optional(),
  notificationsEnabled: z.boolean(),
  lastSeenAt: z.string(),
  createdAt: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    plan: z.enum(["basic", "premium"]),
  }),
});

const devicesSchema = z.array(deviceSchema);

type Device = z.infer<typeof deviceSchema>;

const platformLabel: Record<Device["platform"], string> = { ios: "iOS", android: "Android", web: "Web" };

const maskToken = (token: string) => (token.length < 20 ? token : `${token.slice(0, 10)}…${token.slice(-8)}`);

export const copyText = async (value: string, message = "Kopyalandı.") => {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    showApiErrorToast({ message: "Bu tarayıcı panoya kopyalamayı desteklemiyor." }, "Kopyalanamadı");
    return;
  }
  await navigator.clipboard.writeText(value);
  showApiSuccessToast({ message }, message);
};

export function AdminDevices() {
  const [platform, setPlatform] = useState<"all" | Device["platform"]>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Device | null>(null);

  const devicesQuery = useApiQuery({
    queryKey: ["admin", "devices"],
    request: { method: "GET", url: "/admin/devices" },
    schema: devicesSchema,
    options: { meta: { errorMessage: "Cihaz listesi alınamadı." } },
  });

  const devices = useMemo(() => devicesQuery.data ?? [], [devicesQuery.data]);
  const countBy = (value: Device["platform"]) => devices.filter((device) => device.platform === value).length;
  const enabledCount = devices.filter((device) => device.notificationsEnabled).length;

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return devices.filter(
      (device) =>
        (platform === "all" || device.platform === platform) &&
        (!query || `${device.user.email} ${device.token}`.toLocaleLowerCase("tr").includes(query))
    );
  }, [devices, platform, search]);

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title="Cihazlar"
        description={
          devicesQuery.data ? (
            <>
              Push bildirimi alabilen cihazlar. <span className="admin-num text-foreground">{enabledCount}</span> tanesinde
              bildirimler açık. En son görülen önce.
            </>
          ) : (
            "Push bildirimi alabilen cihazlar, en son görülen önce."
          )
        }
        actions={<RefreshButton onClick={() => devicesQuery.refetch()} fetching={devicesQuery.isFetching} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedFilter
          label="Platform"
          value={platform}
          onChange={setPlatform}
          options={[
            { value: "all", label: "Tümü", count: devices.length },
            { value: "ios", label: "iOS", count: countBy("ios") },
            { value: "android", label: "Android", count: countBy("android") },
          ]}
        />
        <InputGroup className="h-10 w-full max-w-[300px] rounded-full">
          <InputGroupAddon>
            <SearchIcon className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="E-posta veya token ara"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
      </div>

      <Panel className="overflow-hidden">
        {devicesQuery.isLoading ? (
          <SkeletonRows rows={8} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={SmartphoneIcon}
            title={devices.length === 0 ? "Kayıtlı cihaz yok" : "Eşleşen cihaz yok"}
            description={
              devices.length === 0
                ? "Uygulamada bildirim izni veren her cihaz burada görünür."
                : "Başka bir platform seç ya da aramayı değiştir."
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[var(--admin-hairline)] hover:bg-transparent">
                <TableHead className={tableStyles.head}>Kullanıcı</TableHead>
                <TableHead className={tableStyles.head}>Platform</TableHead>
                <TableHead className={tableStyles.head}>Sürüm</TableHead>
                <TableHead className={tableStyles.head}>Dil</TableHead>
                <TableHead className={tableStyles.head}>Bildirim</TableHead>
                <TableHead className={tableStyles.head}>Token</TableHead>
                <TableHead className={tableStyles.head}>Son görülme</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((device) => (
                <TableRow
                  key={device.id}
                  className={`${tableStyles.row} cursor-pointer`}
                  onClick={() => setSelected(device)}
                >
                  <TableCell className={tableStyles.cell}>
                    <div className="flex items-center gap-2.5">
                      <span className="max-w-[260px] truncate">{device.user.email}</span>
                      <PlanBadge plan={device.user.plan} />
                    </div>
                  </TableCell>
                  <TableCell className={tableStyles.cell}>{platformLabel[device.platform]}</TableCell>
                  <TableCell className={`${tableStyles.cell} admin-num text-muted-foreground`}>{device.appVersion ?? "—"}</TableCell>
                  <TableCell className={`${tableStyles.cell} text-muted-foreground uppercase`}>{device.deviceLanguage ?? "—"}</TableCell>
                  <TableCell className={tableStyles.cell}>
                    {device.notificationsEnabled ? (
                      <BellRingIcon className="size-4 text-[var(--admin-success)]" strokeWidth={1.7} aria-label="Açık" />
                    ) : (
                      <BellOffIcon className="size-4 text-muted-foreground" strokeWidth={1.7} aria-label="Kapalı" />
                    )}
                  </TableCell>
                  <TableCell className={tableStyles.cell}>
                    <Mono>{maskToken(device.token)}</Mono>
                  </TableCell>
                  <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                    <TimeAgo value={device.lastSeenAt} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full border-[var(--admin-hairline)] sm:max-w-[440px]">
          {selected ? (
            <>
              <SheetHeader className="px-6 pt-6">
                <SheetTitle className="text-[20px] tracking-[-0.02em]">{platformLabel[selected.platform]} cihazı</SheetTitle>
                <SheetDescription>{selected.user.email}</SheetDescription>
              </SheetHeader>
              <div className="grid grid-cols-2 gap-x-5 gap-y-5 px-6">
                <Field label="Plan">
                  <PlanBadge plan={selected.user.plan} />
                </Field>
                <Field label="Bildirim">{selected.notificationsEnabled ? "Açık" : "Kapalı"}</Field>
                <Field label="Uygulama sürümü">{selected.appVersion ?? "—"}</Field>
                <Field label="Cihaz dili">{selected.deviceLanguage ?? "—"}</Field>
                <Field label="Son görülme">{formatDateTime(selected.lastSeenAt)}</Field>
                <Field label="İlk kayıt">{formatDateTime(selected.createdAt)}</Field>
                <Field label="Push token" className="col-span-2">
                  <p className="rounded-[14px] border border-[var(--admin-hairline)] bg-black/30 p-3 font-mono text-[12px] leading-relaxed break-all text-muted-foreground">
                    {selected.token}
                  </p>
                </Field>
              </div>
              <div className="mt-auto px-6 pb-6">
                <Button className="w-full rounded-full" onClick={() => void copyText(selected.token, "Token kopyalandı.")}>
                  <CopyIcon className="size-4" />
                  Token&apos;ı kopyala
                </Button>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
