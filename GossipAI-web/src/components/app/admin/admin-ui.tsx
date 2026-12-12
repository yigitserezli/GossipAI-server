"use client";

import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

/* ------------------------------------------------------------------ dates */

const relativeFormatter = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });
const dateTimeFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDateTime = (value?: string | null) =>
  value ? dateTimeFormatter.format(new Date(value)) : "—";

export const formatRelative = (value?: string | null) => {
  if (!value) return "—";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return relativeFormatter.format(seconds, "second");
  if (abs < 3600) return relativeFormatter.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relativeFormatter.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return relativeFormatter.format(Math.round(seconds / 86400), "day");
  return dateTimeFormatter.format(new Date(value));
};

/** A relative time with the exact time on hover. */
export function TimeAgo({ value, className }: { value?: string | null; className?: string }) {
  return (
    <time dateTime={value ?? undefined} title={formatDateTime(value)} className={cn("admin-num", className)}>
      {formatRelative(value)}
    </time>
  );
}

export const formatNumber = (value: number) => value.toLocaleString("tr-TR");

/* ---------------------------------------------------------------- layout */

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 space-y-1.5">
        <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">{title}</h1>
        <p className="max-w-[68ch] text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ className, children, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "rounded-[22px] border border-[var(--admin-hairline)] bg-[var(--admin-fill)]",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** A labelled read-only value inside detail panes. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <div className="text-[14px] break-words">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------- sliding filters */

/**
 * Measures the active child of a container so one indicator can glide to it.
 * Shared by the sidebar and every segmented filter: selection always moves.
 */
export function useSlidingIndicator<T extends string>(active: T) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef(new Map<T, HTMLElement>());
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      const item = itemRefs.current.get(active);
      if (!container || !item) return;
      const c = container.getBoundingClientRect();
      const i = item.getBoundingClientRect();
      setRect({ x: i.left - c.left, y: i.top - c.top, w: i.width, h: i.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [active]);

  const register = (key: T) => (node: HTMLElement | null) => {
    if (node) itemRefs.current.set(key, node);
    else itemRefs.current.delete(key);
  };

  return { containerRef, register, rect };
}

export function SlidingIndicator({
  rect,
  className,
}: {
  rect: { x: number; y: number; w: number; h: number } | null;
  className?: string;
}) {
  if (!rect) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-0 left-0 rounded-full transition-[transform,width,height] duration-300 ease-[var(--admin-ease)]",
        className
      )}
      style={{ width: rect.w, height: rect.h, transform: `translate(${rect.x}px, ${rect.y}px)` }}
    />
  );
}

export type SegmentOption<T extends string> = { value: T; label: string; count?: number; dot?: string };

export function SegmentedFilter<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  label: string;
}) {
  const { containerRef, register, rect } = useSlidingIndicator(value);
  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={label}
      className="relative inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--admin-hairline)] bg-black/30 p-1"
    >
      <SlidingIndicator rect={rect} className="bg-white/[0.09] shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={register(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative z-10 inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200",
              selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.dot ? <span className="size-1.5 rounded-full" style={{ background: option.dot }} /> : null}
            {option.label}
            {option.count !== undefined ? (
              <span className={cn("admin-num text-[12px]", selected ? "text-foreground/70" : "text-muted-foreground/70")}>
                {formatNumber(option.count)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------- tokens UI */

export const tone = {
  success: "var(--admin-success)",
  warning: "var(--admin-warning)",
  danger: "var(--admin-danger)",
  info: "var(--admin-info)",
  neutral: "rgba(255,255,255,0.35)",
} as const;

export function StatusDot({ color, label, pulse }: { color: string; label: string; pulse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] whitespace-nowrap">
      <span className={cn("size-2 rounded-full", pulse && "admin-pulse")} style={{ background: color }} />
      {label}
    </span>
  );
}

export function PlanBadge({ plan }: { plan: "basic" | "premium" }) {
  return plan === "premium" ? (
    <span className="inline-flex h-6 items-center rounded-full bg-[var(--admin-fill-active)] px-2.5 text-[12px] font-medium text-[#d9b8ff]">
      Premium
    </span>
  ) : (
    <span className="inline-flex h-6 items-center rounded-full border border-[var(--admin-hairline)] px-2.5 text-[12px] text-muted-foreground">
      Basic
    </span>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[12px] text-muted-foreground", className)}>{children}</span>;
}

/* --------------------------------------------------------------- states */

export function RefreshButton({ onClick, fetching }: { onClick: () => void; fetching: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" onClick={onClick} aria-label="Yenile">
          <RotateCwIcon className={cn("size-4", fetching && "animate-spin")} strokeWidth={1.8} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Yenile</TooltipContent>
    </Tooltip>
  );
}

export function SkeletonRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2 p-5", className)} aria-busy="true" aria-label="Yükleniyor">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4">
          <div className="admin-shimmer h-4 w-1/4 rounded-full" />
          <div className="admin-shimmer h-4 flex-1 rounded-full" style={{ opacity: 1 - index * 0.1 }} />
          <div className="admin-shimmer h-4 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  className,
}: {
  icon: IconType;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-14 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-full border border-[var(--admin-hairline)] bg-white/[0.03]">
        <Icon className="size-5 text-muted-foreground" strokeWidth={1.6} />
      </span>
      <div className="space-y-1">
        <p className="text-[15px] font-medium">{title}</p>
        <p className="mx-auto max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/** Table cell classes shared by every admin list, so rows read the same everywhere. */
export const tableStyles = {
  head: "h-10 px-5 text-[12px] font-medium text-muted-foreground",
  row: "border-[var(--admin-hairline)] transition-colors duration-150 hover:bg-[var(--admin-fill-hover)]",
  cell: "px-5 py-3 text-[14px]",
  selectedRow: "bg-[var(--admin-fill-active)] hover:bg-[var(--admin-fill-active)]",
};
