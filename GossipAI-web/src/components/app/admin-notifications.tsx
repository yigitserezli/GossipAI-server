"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BellRingIcon,
  CopyIcon,
  LanguagesIcon,
  Loader2Icon,
  PlayIcon,
  RotateCcwIcon,
  SendIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useApiMutation, useApiQuery } from "@/lib/query/hooks";
import { showApiErrorToast, showApiSuccessToast, showValidationErrorToast } from "@/lib/toast/notify";
import { cn } from "@/lib/utils";
import { copyText } from "./admin-devices";
import {
  AdminPageHeader,
  EmptyState,
  Field,
  Mono,
  Panel,
  PanelHeader,
  RefreshButton,
  SegmentedFilter,
  SkeletonRows,
  StatusDot,
  TimeAgo,
  formatDateTime,
  formatNumber,
  tableStyles,
  tone,
} from "./admin/admin-ui";

type SupportedLanguageKey =
  | "tr"
  | "en"
  | "de"
  | "fr"
  | "it"
  | "es"
  | "ru"
  | "zh"
  | "ja"
  | "ko"
  | "uk"
  | "pt"
  | "es-419";

const LANGUAGE_LABELS: Record<SupportedLanguageKey, string> = {
  en: "İngilizce",
  tr: "Türkçe",
  de: "Almanca",
  fr: "Fransızca",
  it: "İtalyanca",
  es: "İspanyolca",
  ru: "Rusça",
  zh: "Çince",
  ja: "Japonca",
  ko: "Korece",
  uk: "Ukraynaca",
  pt: "Portekizce",
  "es-419": "İspanyolca (Latin Amerika)",
};

const ALL_LANGUAGES = Object.keys(LANGUAGE_LABELS) as SupportedLanguageKey[];

const scenarioOptions = [
  "inactivity_3d",
  "inactivity_7d",
  "inactivity_10d",
  "inactivity_15d",
  "inactivity_30d",
  "weekly_free_upsell",
  "manual_broadcast",
] as const;

const SCENARIO_LABELS: Record<(typeof scenarioOptions)[number], string> = {
  inactivity_3d: "3 gün pasif",
  inactivity_7d: "7 gün pasif",
  inactivity_10d: "10 gün pasif",
  inactivity_15d: "15 gün pasif",
  inactivity_30d: "30 gün pasif",
  weekly_free_upsell: "Haftalık premium teklifi",
  manual_broadcast: "Manuel duyuru",
};

const campaignStatusOptions = ["draft", "scheduled", "sent", "cancelled"] as const;
const planOptions = ["basic", "premium"] as const;
const deliveryStatusOptions = ["queued", "sent", "failed"] as const;

const CAMPAIGN_STATUS: Record<(typeof campaignStatusOptions)[number], { label: string; color: string }> = {
  draft: { label: "Taslak", color: tone.neutral },
  scheduled: { label: "Zamanlanmış", color: tone.info },
  sent: { label: "Gönderildi", color: tone.success },
  cancelled: { label: "İptal edildi", color: tone.danger },
};

const DELIVERY_STATUS: Record<(typeof deliveryStatusOptions)[number], { label: string; color: string }> = {
  queued: { label: "Kuyrukta", color: tone.neutral },
  sent: { label: "İletildi", color: tone.success },
  failed: { label: "Başarısız", color: tone.danger },
};

const PLAN_LABELS = { all: "Herkes", basic: "Basic", premium: "Premium" } as const;
const PLATFORM_LABELS = { ios: "iOS", android: "Android", web: "Web" } as const;

const campaignSchema = z.object({
  id: z.string(),
  scenario: z.enum(scenarioOptions),
  status: z.enum(campaignStatusOptions),
  targetPlan: z.enum(planOptions).nullable().optional(),
  scheduledAt: z.string().nullable().optional(),
  sentAt: z.string().nullable().optional(),
  createdAt: z.string(),
});

const campaignsSchema = z.array(campaignSchema);

const campaignStatsSchema = z.object({
  campaign: campaignSchema,
  stats: z.object({
    total: z.number(),
    successRate: z.number(),
    byStatus: z.object({
      queued: z.number(),
      sent: z.number(),
      failed: z.number(),
    }),
  }),
});

const deliverySchema = z.object({
  id: z.string(),
  status: z.enum(deliveryStatusOptions),
  sentAt: z.string().nullable().optional(),
  errorMessage: z.string().nullable().optional(),
  createdAt: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    preferredLanguage: z.string(),
    plan: z.enum(planOptions),
  }),
  device: z.object({
    id: z.string(),
    platform: z.enum(["ios", "android", "web"]),
    deviceLanguage: z.string().nullable().optional(),
    notificationsEnabled: z.boolean(),
    token: z.string(),
  }),
});

const deliveriesSchema = z.array(deliverySchema);

const dispatchResultSchema = z.object({
  campaignId: z.string(),
  scenario: z.string(),
  targetDevices: z.number(),
  sent: z.number(),
  failed: z.number(),
});

const automationResultSchema = z.object({
  inactivity: z.array(
    z.object({
      scenario: z.string(),
      sent: z.number(),
      failed: z.number(),
      targetDevices: z.number(),
    })
  ),
  weeklyFreeUpsell: z.object({
    sent: z.number(),
    failed: z.number(),
    targetDevices: z.number(),
  }),
  scheduled: z.array(
    z.object({
      campaignId: z.string(),
      sent: z.number(),
      failed: z.number(),
      targetDevices: z.number(),
    })
  ),
});

const retryDeliveryResultSchema = z.object({
  campaignId: z.string(),
  sourceDeliveryId: z.string(),
  retriedDeliveryId: z.string(),
  status: z.enum(["queued", "sent", "failed"]),
  errorMessage: z.string().optional(),
});

const autoTranslateResultSchema = z.object({
  titleByLanguage: z.record(z.string(), z.string()),
  bodyByLanguage: z.record(z.string(), z.string()),
});

const createCampaignFormSchema = z.object({
  scenario: z.enum(scenarioOptions),
  status: z.enum(["draft", "scheduled"] as const),
  titleEn: z.string().min(3, "Başlık en az 3 karakter olmalı"),
  bodyEn: z.string().min(5, "Metin en az 5 karakter olmalı"),
  deepLink: z.string().min(1, "Deep link boş olamaz"),
  targetPlan: z.enum(["all", ...planOptions] as const),
  scheduledAt: z.string().optional(),
});

type Campaign = z.infer<typeof campaignSchema>;

function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">
      {children}
    </label>
  );
}

/** How the push will look on a lock screen, so copy is judged where it lands. */
function PushPreview({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[18px] border border-[var(--admin-hairline)] bg-white/[0.05] p-3.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)] backdrop-blur-sm">
      <div className="flex items-start gap-3">
        <Image
          src="/AppIcons/Assets.xcassets/AppIcon.appiconset/180.png"
          alt=""
          width={36}
          height={36}
          className="rounded-[9px]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold">{title || "Bildirim başlığı"}</p>
            <span className="shrink-0 text-[11px] text-muted-foreground">şimdi</span>
          </div>
          <p className={cn("mt-0.5 line-clamp-3 text-[13px] leading-snug", !body && "text-muted-foreground")}>
            {body || "Bildirim metni burada görünür."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function AdminNotifications() {
  const queryClient = useQueryClient();

  const [scenarioFilter, setScenarioFilter] = useState<"all" | (typeof scenarioOptions)[number]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | (typeof campaignStatusOptions)[number]>("all");
  const [planFilter, setPlanFilter] = useState<"all" | (typeof planOptions)[number]>("all");

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<"all" | (typeof deliveryStatusOptions)[number]>("all");
  const [deliveryLimit, setDeliveryLimit] = useState(100);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);
  const [campaignToDispatch, setCampaignToDispatch] = useState<Campaign | null>(null);

  const [form, setForm] = useState({
    scenario: "manual_broadcast" as (typeof scenarioOptions)[number],
    status: "draft" as "draft" | "scheduled",
    titleEn: "",
    bodyEn: "",
    deepLink: "gossipai://tabs/home",
    targetPlan: "all" as "all" | (typeof planOptions)[number],
    scheduledAt: "",
  });

  const [translations, setTranslations] = useState<{
    titleByLanguage: Partial<Record<SupportedLanguageKey, string>>;
    bodyByLanguage: Partial<Record<SupportedLanguageKey, string>>;
  }>({ titleByLanguage: {}, bodyByLanguage: {} });

  const hasTranslations = Object.keys(translations.titleByLanguage).length > 0;

  const campaignsQuery = useApiQuery({
    queryKey: ["notifications", "campaigns", scenarioFilter, statusFilter, planFilter],
    request: {
      method: "GET",
      url: "/notifications/campaigns",
      params: {
        ...(scenarioFilter !== "all" ? { scenario: scenarioFilter } : {}),
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(planFilter !== "all" ? { targetPlan: planFilter } : {}),
      },
    },
    schema: campaignsSchema,
    options: { meta: { errorMessage: "Kampanya listesi alınamadı." } },
  });

  const selectedCampaign = useMemo(
    () => campaignsQuery.data?.find((item) => item.id === selectedCampaignId) ?? null,
    [campaignsQuery.data, selectedCampaignId]
  );

  const statsQuery = useApiQuery({
    queryKey: ["notifications", "campaign", selectedCampaignId, "stats"],
    request: {
      method: "GET",
      url: selectedCampaignId ? `/notifications/campaigns/${selectedCampaignId}/stats` : "/notifications/campaigns",
    },
    schema: campaignStatsSchema,
    options: {
      enabled: Boolean(selectedCampaignId),
      meta: { errorMessage: "Kampanya istatistikleri alınamadı." },
    },
  });

  const deliveriesQuery = useApiQuery({
    queryKey: ["notifications", "campaign", selectedCampaignId, "deliveries", deliveryStatusFilter, deliveryLimit],
    request: {
      method: "GET",
      url: selectedCampaignId ? `/notifications/campaigns/${selectedCampaignId}/deliveries` : "/notifications/campaigns",
      params: {
        ...(deliveryStatusFilter !== "all" ? { status: deliveryStatusFilter } : {}),
        limit: deliveryLimit,
      },
    },
    schema: deliveriesSchema,
    options: {
      enabled: Boolean(selectedCampaignId),
      meta: { errorMessage: "Gönderim kayıtları alınamadı." },
    },
  });

  const selectedDelivery = useMemo(
    () => deliveriesQuery.data?.find((item) => item.id === selectedDeliveryId) ?? null,
    [deliveriesQuery.data, selectedDeliveryId]
  );

  const autoTranslateMutation = useApiMutation({
    schema: autoTranslateResultSchema,
    request: (payload: { titleEn: string; bodyEn: string }) => ({
      method: "POST",
      url: "/notifications/campaigns/auto-translate",
      data: payload,
    }),
    options: {
      onSuccess: (response) => {
        setTranslations({
          titleByLanguage: response.titleByLanguage as Partial<Record<SupportedLanguageKey, string>>,
          bodyByLanguage: response.bodyByLanguage as Partial<Record<SupportedLanguageKey, string>>,
        });
        showApiSuccessToast(response, "Metin 13 dile çevrildi.");
      },
      onError: (error) => showApiErrorToast(error, "Çeviri başarısız"),
    },
  });

  const createCampaignMutation = useApiMutation({
    schema: campaignSchema,
    request: (payload: z.infer<typeof createCampaignFormSchema>) => {
      const titleByLanguage: Record<string, string> = { en: payload.titleEn, ...translations.titleByLanguage };
      const bodyByLanguage: Record<string, string> = { en: payload.bodyEn, ...translations.bodyByLanguage };
      // Every supported language needs a value; English is the fallback.
      for (const lang of ALL_LANGUAGES) {
        if (!titleByLanguage[lang]) titleByLanguage[lang] = payload.titleEn;
        if (!bodyByLanguage[lang]) bodyByLanguage[lang] = payload.bodyEn;
      }
      return {
        method: "POST",
        url: "/notifications/campaigns",
        data: {
          scenario: payload.scenario,
          status: payload.status,
          titleByLanguage,
          bodyByLanguage,
          deepLink: payload.deepLink,
          targetPlan: payload.targetPlan === "all" ? undefined : payload.targetPlan,
          scheduledAt:
            payload.status === "scheduled" && payload.scheduledAt
              ? new Date(payload.scheduledAt).toISOString()
              : undefined,
        },
      };
    },
    options: {
      onSuccess: async (response) => {
        showApiSuccessToast(response, "Kampanya oluşturuldu.");
        setTranslations({ titleByLanguage: {}, bodyByLanguage: {} });
        setSelectedCampaignId(response.id);
        await queryClient.invalidateQueries({ queryKey: ["notifications", "campaigns"] });
      },
      onError: (error) => showApiErrorToast(error, "Kampanya oluşturulamadı"),
    },
  });

  const dispatchCampaignMutation = useApiMutation({
    schema: dispatchResultSchema,
    request: (campaignId: string) => ({
      method: "POST",
      url: `/notifications/campaigns/${campaignId}/dispatch`,
    }),
    options: {
      onSuccess: async (response) => {
        showApiSuccessToast(
          response,
          `${formatNumber(response.sent)} cihaza gönderildi${response.failed ? `, ${formatNumber(response.failed)} başarısız` : ""}.`
        );
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["notifications", "campaigns"] }),
          queryClient.invalidateQueries({ queryKey: ["notifications", "campaign", response.campaignId] }),
        ]);
      },
      onError: (error) => showApiErrorToast(error, "Kampanya gönderilemedi"),
      onSettled: () => setCampaignToDispatch(null),
    },
  });

  const cancelCampaignMutation = useApiMutation({
    schema: campaignSchema,
    request: (campaignId: string) => ({
      method: "POST",
      url: `/notifications/campaigns/${campaignId}/cancel`,
    }),
    options: {
      onSuccess: async (response) => {
        showApiSuccessToast(response, "Kampanya iptal edildi.");
        await queryClient.invalidateQueries({ queryKey: ["notifications", "campaigns"] });
      },
      onError: (error) => showApiErrorToast(error, "Kampanya iptal edilemedi"),
    },
  });

  const runAutomationMutation = useApiMutation({
    schema: automationResultSchema,
    request: () => ({ method: "POST", url: "/notifications/automation/run" }),
    options: {
      onSuccess: async (response) => {
        const sent =
          response.inactivity.reduce((sum, item) => sum + item.sent, 0) +
          response.weeklyFreeUpsell.sent +
          response.scheduled.reduce((sum, item) => sum + item.sent, 0);
        showApiSuccessToast(response, `Otomasyon çalıştı, ${formatNumber(sent)} bildirim gönderildi.`);
        await queryClient.invalidateQueries({ queryKey: ["notifications", "campaigns"] });
      },
      onError: (error) => showApiErrorToast(error, "Otomasyon çalıştırılamadı"),
    },
  });

  const retryDeliveryMutation = useApiMutation({
    schema: retryDeliveryResultSchema,
    request: (payload: { campaignId: string; deliveryId: string }) => ({
      method: "POST",
      url: `/notifications/campaigns/${payload.campaignId}/deliveries/${payload.deliveryId}/retry`,
    }),
    options: {
      onSuccess: async (response) => {
        showApiSuccessToast(response, response.status === "failed" ? "Yeniden denendi, yine başarısız." : "Yeniden gönderildi.");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["notifications", "campaign", response.campaignId, "deliveries"] }),
          queryClient.invalidateQueries({ queryKey: ["notifications", "campaign", response.campaignId, "stats"] }),
        ]);
      },
      onError: (error) => showApiErrorToast(error, "Yeniden gönderilemedi"),
    },
  });

  const resetTranslations = () => setTranslations({ titleByLanguage: {}, bodyByLanguage: {} });

  const onAutoTranslate = () => {
    if (form.titleEn.length < 3) {
      showApiErrorToast({ message: "Başlık en az 3 karakter olmalı." }, "Form eksik");
      return;
    }
    if (form.bodyEn.length < 5) {
      showApiErrorToast({ message: "Metin en az 5 karakter olmalı." }, "Form eksik");
      return;
    }
    autoTranslateMutation.mutate({ titleEn: form.titleEn, bodyEn: form.bodyEn });
  };

  const onCreateCampaign = () => {
    const parsed = createCampaignFormSchema.safeParse(form);
    if (!parsed.success) {
      showValidationErrorToast(parsed.error, "Kampanya formu eksik");
      return;
    }
    if (parsed.data.status === "scheduled" && !parsed.data.scheduledAt) {
      showApiErrorToast({ message: "Zamanlanmış kampanya için tarih seç." }, "Form eksik");
      return;
    }
    createCampaignMutation.mutate(parsed.data);
  };

  const stats = statsQuery.data?.stats;
  const canDispatch = (campaign: Campaign) => campaign.status === "draft" || campaign.status === "scheduled";

  return (
    <div className="space-y-7">
      <AdminPageHeader
        title="Bildirimler"
        description="Push kampanyası yaz, 13 dile çevir, gönder ve teslimatı izle. Pasiflik ve haftalık teklif kampanyaları otomasyonla kendiliğinden gider."
        actions={
          <>
            <RefreshButton onClick={() => campaignsQuery.refetch()} fetching={campaignsQuery.isFetching} />
            <Button
              variant="outline"
              className="h-9 rounded-full px-4"
              onClick={() => runAutomationMutation.mutate(undefined)}
              disabled={runAutomationMutation.isPending}
            >
              {runAutomationMutation.isPending ? <Loader2Icon className="animate-spin" /> : <PlayIcon />}
              Otomasyonu şimdi çalıştır
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[420px_1fr]">
        <Panel>
          <PanelHeader title="Yeni kampanya" description="İngilizce yaz; çeviri her dile ayrı metin üretir." />
          <div className="space-y-5 px-5 pb-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="campaign-scenario">Senaryo</Label>
                <NativeSelect
                  id="campaign-scenario"
                  className="w-full [&_select]:h-10 [&_select]:rounded-[12px]"
                  value={form.scenario}
                  onChange={(e) => setForm((prev) => ({ ...prev, scenario: e.target.value as typeof form.scenario }))}
                >
                  {scenarioOptions.map((option) => (
                    <NativeSelectOption key={option} value={option}>
                      {SCENARIO_LABELS[option]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="campaign-plan">Hedef</Label>
                <NativeSelect
                  id="campaign-plan"
                  className="w-full [&_select]:h-10 [&_select]:rounded-[12px]"
                  value={form.targetPlan}
                  onChange={(e) => setForm((prev) => ({ ...prev, targetPlan: e.target.value as typeof form.targetPlan }))}
                >
                  {(["all", ...planOptions] as const).map((option) => (
                    <NativeSelectOption key={option} value={option}>
                      {PLAN_LABELS[option]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Zamanlama</Label>
              <div className="flex flex-wrap items-center gap-3">
                <SegmentedFilter
                  label="Zamanlama"
                  value={form.status}
                  onChange={(status) => setForm((prev) => ({ ...prev, status }))}
                  options={[
                    { value: "draft", label: "Taslak" },
                    { value: "scheduled", label: "Zamanla" },
                  ]}
                />
                {form.status === "scheduled" ? (
                  <Input
                    type="datetime-local"
                    aria-label="Gönderim zamanı"
                    className="admin-enter-side h-10 w-auto flex-1 rounded-[12px]"
                    value={form.scheduledAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, scheduledAt: e.target.value }))}
                  />
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campaign-title">Başlık (İngilizce)</Label>
              <Input
                id="campaign-title"
                className="h-10 rounded-[12px]"
                placeholder="We miss you"
                value={form.titleEn}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, titleEn: e.target.value }));
                  resetTranslations();
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="campaign-body">Metin (İngilizce)</Label>
              <Textarea
                id="campaign-body"
                className="min-h-[88px] rounded-[12px]"
                placeholder="Your personas have new insights waiting."
                value={form.bodyEn}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, bodyEn: e.target.value }));
                  resetTranslations();
                }}
              />
            </div>

            <PushPreview title={form.titleEn} body={form.bodyEn} />

            <div className="space-y-1.5">
              <Label htmlFor="campaign-link">Açılacak ekran (deep link)</Label>
              <Input
                id="campaign-link"
                className="h-10 rounded-[12px] font-mono text-[13px]"
                value={form.deepLink}
                onChange={(e) => setForm((prev) => ({ ...prev, deepLink: e.target.value }))}
              />
            </div>

            {hasTranslations ? (
              <details className="admin-enter group rounded-[14px] border border-[var(--admin-hairline)] bg-black/20">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13px]">
                  <LanguagesIcon className="size-4 text-[#c38eff]" strokeWidth={1.7} />
                  <span className="flex-1">12 dilde çeviri hazır</span>
                  <span className="text-muted-foreground group-open:hidden">Göster</span>
                  <span className="hidden text-muted-foreground group-open:inline">Gizle</span>
                </summary>
                <div className="max-h-64 space-y-3 overflow-y-auto border-t border-[var(--admin-hairline)] px-4 py-3">
                  {ALL_LANGUAGES.filter((lang) => lang !== "en").map((lang) => (
                    <div key={lang} className="space-y-0.5 text-[13px]">
                      <p className="text-[12px] text-muted-foreground">{LANGUAGE_LABELS[lang]}</p>
                      <p className="font-medium">{translations.titleByLanguage[lang] ?? "—"}</p>
                      <p className="text-muted-foreground">{translations.bodyByLanguage[lang] ?? "—"}</p>
                    </div>
                  ))}
                </div>
              </details>
            ) : null}

            {hasTranslations ? (
              <Button
                className="h-11 w-full rounded-full text-[15px] font-semibold"
                onClick={onCreateCampaign}
                disabled={createCampaignMutation.isPending}
              >
                {createCampaignMutation.isPending ? <Loader2Icon className="animate-spin" /> : null}
                Kampanyayı oluştur
              </Button>
            ) : (
              <Button
                className="h-11 w-full rounded-full text-[15px] font-semibold"
                onClick={onAutoTranslate}
                disabled={autoTranslateMutation.isPending || !form.titleEn || !form.bodyEn}
              >
                {autoTranslateMutation.isPending ? <Loader2Icon className="animate-spin" /> : <LanguagesIcon />}
                {autoTranslateMutation.isPending ? "Çevriliyor" : "13 dile çevir"}
              </Button>
            )}
          </div>
        </Panel>

        <div className="min-w-0 space-y-5">
          <Panel className="overflow-hidden">
            <PanelHeader
              title="Kampanyalar"
              description="Detay için bir kampanya seç."
              actions={
                <>
                  <NativeSelect
                    size="sm"
                    aria-label="Senaryo filtresi"
                    className="[&_select]:h-8 [&_select]:rounded-full"
                    value={scenarioFilter}
                    onChange={(e) => setScenarioFilter(e.target.value as typeof scenarioFilter)}
                  >
                    <NativeSelectOption value="all">Tüm senaryolar</NativeSelectOption>
                    {scenarioOptions.map((option) => (
                      <NativeSelectOption key={option} value={option}>
                        {SCENARIO_LABELS[option]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <NativeSelect
                    size="sm"
                    aria-label="Plan filtresi"
                    className="[&_select]:h-8 [&_select]:rounded-full"
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value as typeof planFilter)}
                  >
                    <NativeSelectOption value="all">Tüm planlar</NativeSelectOption>
                    {planOptions.map((option) => (
                      <NativeSelectOption key={option} value={option}>
                        {PLAN_LABELS[option]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </>
              }
            />
            <div className="px-5 pb-4">
              <SegmentedFilter
                label="Kampanya durumu"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "Tümü" },
                  ...campaignStatusOptions.map((status) => ({
                    value: status,
                    label: CAMPAIGN_STATUS[status].label,
                    dot: CAMPAIGN_STATUS[status].color,
                  })),
                ]}
              />
            </div>
            {campaignsQuery.isLoading ? (
              <SkeletonRows rows={5} />
            ) : !campaignsQuery.data?.length ? (
              <EmptyState
                icon={BellRingIcon}
                title="Kampanya yok"
                description="Soldan yeni bir kampanya oluştur ya da filtreleri gevşet."
                className="border-t border-[var(--admin-hairline)]"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-[var(--admin-hairline)] hover:bg-transparent">
                    <TableHead className={tableStyles.head}>Senaryo</TableHead>
                    <TableHead className={tableStyles.head}>Durum</TableHead>
                    <TableHead className={tableStyles.head}>Hedef</TableHead>
                    <TableHead className={tableStyles.head}>Oluşturuldu</TableHead>
                    <TableHead className={tableStyles.head} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaignsQuery.data.map((campaign) => {
                    const selected = campaign.id === selectedCampaignId;
                    return (
                      <TableRow
                        key={campaign.id}
                        className={cn(tableStyles.row, "cursor-pointer", selected && tableStyles.selectedRow)}
                        onClick={() => setSelectedCampaignId(campaign.id)}
                        aria-selected={selected}
                      >
                        <TableCell className={`${tableStyles.cell} font-medium`}>{SCENARIO_LABELS[campaign.scenario]}</TableCell>
                        <TableCell className={tableStyles.cell}>
                          <StatusDot
                            color={CAMPAIGN_STATUS[campaign.status].color}
                            label={CAMPAIGN_STATUS[campaign.status].label}
                            pulse={campaign.status === "scheduled"}
                          />
                          {campaign.status === "scheduled" && campaign.scheduledAt ? (
                            <p className="mt-0.5 pl-4 text-[12px] text-muted-foreground">{formatDateTime(campaign.scheduledAt)}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                          {PLAN_LABELS[campaign.targetPlan ?? "all"]}
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                          <TimeAgo value={campaign.createdAt} />
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} text-right`}>
                          {canDispatch(campaign) ? (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                className="rounded-full px-3"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCampaignToDispatch(campaign);
                                }}
                                disabled={dispatchCampaignMutation.isPending}
                              >
                                <SendIcon />
                                Gönder
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="rounded-full px-3 text-muted-foreground"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cancelCampaignMutation.mutate(campaign.id);
                                }}
                                disabled={cancelCampaignMutation.isPending}
                              >
                                <XIcon />
                                İptal
                              </Button>
                            </div>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Panel>

          {selectedCampaign ? (
            <Panel key={selectedCampaign.id} className="admin-enter overflow-hidden">
              <PanelHeader
                title={`${SCENARIO_LABELS[selectedCampaign.scenario]} · teslimat`}
                description={
                  stats ? (
                    <>
                      Başarı oranı <span className="admin-num text-foreground">%{stats.successRate}</span>
                      {selectedCampaign.sentAt ? <> · gönderim {formatDateTime(selectedCampaign.sentAt)}</> : null}
                    </>
                  ) : (
                    "Teslimat kayıtları"
                  )
                }
                actions={
                  <>
                    <NativeSelect
                      size="sm"
                      aria-label="Gösterilecek kayıt sayısı"
                      className="[&_select]:h-8 [&_select]:rounded-full"
                      value={String(deliveryLimit)}
                      onChange={(e) => setDeliveryLimit(Number(e.target.value))}
                    >
                      {[50, 100, 250, 500].map((limit) => (
                        <NativeSelectOption key={limit} value={limit}>
                          Son {limit} kayıt
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                    <RefreshButton onClick={() => deliveriesQuery.refetch()} fetching={deliveriesQuery.isFetching} />
                  </>
                }
              />
              <div className="px-5 pb-4">
                <SegmentedFilter
                  label="Teslimat durumu"
                  value={deliveryStatusFilter}
                  onChange={setDeliveryStatusFilter}
                  options={[
                    { value: "all", label: "Tümü", count: stats?.total },
                    ...deliveryStatusOptions.map((status) => ({
                      value: status,
                      label: DELIVERY_STATUS[status].label,
                      count: stats?.byStatus[status],
                      dot: DELIVERY_STATUS[status].color,
                    })),
                  ]}
                />
              </div>
              {deliveriesQuery.isLoading ? (
                <SkeletonRows rows={4} />
              ) : !deliveriesQuery.data?.length ? (
                <EmptyState
                  icon={SendIcon}
                  title="Teslimat kaydı yok"
                  description="Kampanya gönderildiğinde her cihaz için bir kayıt burada görünür."
                  className="border-t border-[var(--admin-hairline)]"
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-[var(--admin-hairline)] hover:bg-transparent">
                      <TableHead className={tableStyles.head}>Durum</TableHead>
                      <TableHead className={tableStyles.head}>Kullanıcı</TableHead>
                      <TableHead className={tableStyles.head}>Dil</TableHead>
                      <TableHead className={tableStyles.head}>Platform</TableHead>
                      <TableHead className={tableStyles.head}>Zaman</TableHead>
                      <TableHead className={tableStyles.head}>Hata</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveriesQuery.data.map((delivery) => (
                      <TableRow
                        key={delivery.id}
                        className={cn(tableStyles.row, "cursor-pointer")}
                        onClick={() => setSelectedDeliveryId(delivery.id)}
                      >
                        <TableCell className={tableStyles.cell}>
                          <StatusDot color={DELIVERY_STATUS[delivery.status].color} label={DELIVERY_STATUS[delivery.status].label} />
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} max-w-[240px] truncate`}>{delivery.user.email}</TableCell>
                        <TableCell className={`${tableStyles.cell} text-muted-foreground uppercase`}>
                          {delivery.user.preferredLanguage}
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                          {PLATFORM_LABELS[delivery.device.platform]}
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} text-muted-foreground`}>
                          <TimeAgo value={delivery.sentAt ?? delivery.createdAt} />
                        </TableCell>
                        <TableCell className={`${tableStyles.cell} max-w-[260px] truncate text-[13px] text-[var(--admin-danger)]`}>
                          {delivery.errorMessage ?? ""}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>
          ) : (
            <Panel>
              <EmptyState
                icon={SendIcon}
                title="Teslimatı görmek için kampanya seç"
                description="Seçtiğin kampanyanın kaç cihaza ulaştığı, başarısız olanlar ve hata nedenleri burada açılır."
              />
            </Panel>
          )}
        </div>
      </div>

      <AlertDialog open={Boolean(campaignToDispatch)} onOpenChange={(open) => !open && setCampaignToDispatch(null)}>
        <AlertDialogContent className="rounded-[22px] border-[var(--admin-hairline)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Kampanya şimdi gönderilsin mi?</AlertDialogTitle>
            <AlertDialogDescription>
              {campaignToDispatch ? SCENARIO_LABELS[campaignToDispatch.scenario] : ""} kampanyası, hedefi (
              {PLAN_LABELS[campaignToDispatch?.targetPlan ?? "all"]}) tutan cihazlara hemen gönderilir. Gönderilen
              bildirim geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Vazgeç</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              disabled={dispatchCampaignMutation.isPending}
              onClick={() => campaignToDispatch && dispatchCampaignMutation.mutate(campaignToDispatch.id)}
            >
              <SendIcon className="size-4" />
              Şimdi gönder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={Boolean(selectedDelivery)} onOpenChange={(open) => !open && setSelectedDeliveryId(null)}>
        <SheetContent className="w-full border-[var(--admin-hairline)] sm:max-w-[440px]">
          {selectedDelivery ? (
            <>
              <SheetHeader className="px-6 pt-6">
                <SheetTitle className="text-[20px] tracking-[-0.02em]">Teslimat</SheetTitle>
                <SheetDescription>{selectedDelivery.user.email}</SheetDescription>
              </SheetHeader>
              <div className="grid grid-cols-2 gap-5 px-6">
                <Field label="Durum">
                  <StatusDot
                    color={DELIVERY_STATUS[selectedDelivery.status].color}
                    label={DELIVERY_STATUS[selectedDelivery.status].label}
                  />
                </Field>
                <Field label="Platform">{PLATFORM_LABELS[selectedDelivery.device.platform]}</Field>
                <Field label="Kullanıcı dili">{selectedDelivery.user.preferredLanguage.toUpperCase()}</Field>
                <Field label="Zaman">{formatDateTime(selectedDelivery.sentAt ?? selectedDelivery.createdAt)}</Field>
                {selectedDelivery.errorMessage ? (
                  <Field label="Hata" className="col-span-2">
                    <p className="text-[var(--admin-danger)]">{selectedDelivery.errorMessage}</p>
                  </Field>
                ) : null}
                <Field label="Push token" className="col-span-2">
                  <p className="rounded-[14px] border border-[var(--admin-hairline)] bg-black/30 p-3 leading-relaxed break-all">
                    <Mono>{selectedDelivery.device.token}</Mono>
                  </p>
                </Field>
                <Field label="Kayıt" className="col-span-2">
                  <Mono>{selectedDelivery.id}</Mono>
                </Field>
              </div>
              <div className="mt-auto flex gap-2 px-6 pb-6">
                <Button
                  variant="outline"
                  className="h-10 flex-1 rounded-full"
                  onClick={() => void copyText(selectedDelivery.device.token, "Token kopyalandı.")}
                >
                  <CopyIcon />
                  Token&apos;ı kopyala
                </Button>
                {selectedDelivery.status === "failed" && selectedCampaignId ? (
                  <Button
                    className="h-10 flex-1 rounded-full"
                    disabled={retryDeliveryMutation.isPending}
                    onClick={() =>
                      retryDeliveryMutation.mutate({ campaignId: selectedCampaignId, deliveryId: selectedDelivery.id })
                    }
                  >
                    {retryDeliveryMutation.isPending ? <Loader2Icon className="animate-spin" /> : <RotateCcwIcon />}
                    Yeniden dene
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
