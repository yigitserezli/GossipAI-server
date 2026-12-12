"use client";

import Image from "next/image";
import { useEffect, useState, type ComponentType } from "react";
import {
  BellRingIcon,
  LifeBuoyIcon,
  LockIcon,
  MessagesSquareIcon,
  SmartphoneIcon,
  UsersIcon,
} from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { AdminDevices } from "./admin-devices";
import { AdminNotifications } from "./admin-notifications";
import { AdminSupportTickets, useSupportTicketsQuery } from "./admin-support-tickets";
import { AdminTrainingChats, useTrainingUsersQuery } from "./admin-training-chats";
import { AdminUsers } from "./admin-users";
import { SlidingIndicator, formatNumber, useSlidingIndicator } from "./admin/admin-ui";

type AdminSection = "notifications" | "support" | "users" | "training" | "devices";

const navItems: { id: AdminSection; label: string; hash: string; icon: ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: "notifications", label: "Bildirimler", hash: "bildirimler", icon: BellRingIcon },
  { id: "support", label: "Destek", hash: "destek", icon: LifeBuoyIcon },
  { id: "users", label: "Kullanıcılar", hash: "kullanicilar", icon: UsersIcon },
  { id: "training", label: "Eğitim sohbetleri", hash: "egitim", icon: MessagesSquareIcon },
  { id: "devices", label: "Cihazlar", hash: "cihazlar", icon: SmartphoneIcon },
];

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export function RulesDashboard({ onLock }: { onLock?: () => void }) {
  const email = useAuthStore((state) => state.user?.email);
  // Rendered only after AdminGate's client-side session check, so window exists.
  const [activeSection, setActiveSection] = useState<AdminSection>(
    () => navItems.find((item) => `#${item.hash}` === window.location.hash)?.id ?? "notifications"
  );
  const { containerRef, register, rect } = useSlidingIndicator(activeSection);

  const ticketsQuery = useSupportTicketsQuery();
  const trainingQuery = useTrainingUsersQuery();
  const openTickets = ticketsQuery.data?.filter((ticket) => ticket.status === "open").length ?? 0;
  const trainingUsers = trainingQuery.data?.length ?? 0;
  const badges: Partial<Record<AdminSection, number>> = { support: openTickets, training: trainingUsers };

  const select = (section: AdminSection) => {
    setActiveSection(section);
    const hash = navItems.find((item) => item.id === section)?.hash;
    if (hash) window.history.replaceState(null, "", `#${hash}`);
  };

  // Number keys 1–5 move between sections; the hash keeps the section on reload.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const item = navItems[Number(event.key) - 1];
      if (item) {
        event.preventDefault();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        setActiveSection(item.id);
        window.history.replaceState(null, "", `#${item.hash}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="admin-light flex min-h-dvh flex-1 flex-col text-foreground lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 border-b border-[var(--admin-hairline)] px-4 py-5 lg:sticky lg:top-0 lg:h-dvh lg:w-[256px] lg:border-r lg:border-b-0 lg:py-6">
        <div className="flex items-center gap-3 px-2">
          <Image
            src="/AppIcons/Assets.xcassets/AppIcon.appiconset/180.png"
            alt=""
            width={32}
            height={32}
            className="rounded-[9px]"
          />
          <div className="leading-tight">
            <p className="text-[15px] font-semibold tracking-[-0.01em]">GossipAI</p>
            <p className="text-[12px] text-muted-foreground">Yönetim</p>
          </div>
        </div>

        <nav aria-label="Admin bölümleri">
          <div
            ref={containerRef}
            className="relative flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible"
          >
            <SlidingIndicator rect={rect} className="rounded-[12px] bg-white/[0.07]" />
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const selected = item.id === activeSection;
              const badge = badges[item.id];
              return (
                <button
                  key={item.id}
                  ref={register(item.id)}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => select(item.id)}
                  className={cn(
                    "group relative z-10 flex h-10 shrink-0 items-center gap-3 rounded-[12px] px-3 text-left text-[14px] transition-colors duration-200",
                    selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] transition-colors duration-200",
                      selected ? "text-[#c38eff]" : "text-muted-foreground group-hover:text-foreground"
                    )}
                    strokeWidth={1.7}
                  />
                  <span className="flex-1 whitespace-nowrap">{item.label}</span>
                  {badge ? (
                    <span className="admin-num min-w-5 rounded-full bg-[var(--admin-fill-active)] px-1.5 text-center text-[11px] leading-5 font-medium text-[#d9b8ff]">
                      {formatNumber(badge)}
                    </span>
                  ) : (
                    <Kbd className="hidden opacity-0 transition-opacity duration-200 group-hover:opacity-100 lg:inline-flex">
                      {index + 1}
                    </Kbd>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="mt-auto hidden items-center gap-3 rounded-[14px] border border-[var(--admin-hairline)] px-3 py-2.5 lg:flex">
          <span className="relative flex size-2">
            <span className="admin-pulse absolute inset-0 rounded-full bg-[var(--admin-success)]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px]">{email ?? "PIN ile açıldı"}</p>
            <p className="text-[12px] text-muted-foreground">Oturum açık</p>
          </div>
          {onLock ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onLock}
                  aria-label="Paneli kilitle"
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
                >
                  <LockIcon className="size-4" strokeWidth={1.7} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Paneli kilitle</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div key={activeSection} className="admin-enter mx-auto w-full max-w-[1320px]">
          {activeSection === "notifications" && <AdminNotifications />}
          {activeSection === "support" && <AdminSupportTickets />}
          {activeSection === "users" && <AdminUsers />}
          {activeSection === "training" && <AdminTrainingChats />}
          {activeSection === "devices" && <AdminDevices />}
        </div>
      </main>
    </div>
  );
}
