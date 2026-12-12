"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { STORE_LINKS, isStoreLinkLive } from "@/config/store-links";
import type { LandingCopy } from "@/components/app/landing/content";
import { APPLE_PATH, PlayIcon } from "@/components/app/landing/ui";
import { cn } from "@/lib/utils";

export type RevealMotion = "rise" | "title" | "card";

/**
 * Brings its child in as it scrolls into view. Where the browser supports
 * scroll-driven animations the motion is tied to the scroll position itself
 * (see `[data-gai-scroll]` in globals.css), so it eases in and out with the
 * page. Elsewhere it falls back to a one-time fade when the element first
 * appears. Server-rendered content stays visible either way, and reduced
 * motion skips it.
 */
export function Reveal({
  children,
  delay = 0,
  motion = "rise",
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  motion?: RevealMotion;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (supportsScrollTimeline()) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.gaiReveal = "pending";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        element.dataset.gaiReveal = "in";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      data-gai-scroll={motion}
      className={className}
      style={{ "--gai-delay": `${delay}ms`, "--gai-shift": `${Math.round(delay * 0.9)}px` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

function supportsScrollTimeline() {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: view()");
}

/** Staggered entrance on first paint, for content that is above the fold. */
export function enterStyle(delay: number): CSSProperties {
  return { "--gai-delay": `${delay}ms` } as CSSProperties;
}

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 814 1000" aria-hidden="true" className={cn("shrink-0 fill-current", className)}>
      <path d={APPLE_PATH} />
    </svg>
  );
}

/**
 * The page's call to action: the App Store as the one filled brand pill and
 * Google Play beside it as a quiet one, shown only once its listing is live.
 */
export function StoreButtons({ copy, className }: { copy: LandingCopy; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <a
        href={STORE_LINKS.appStore}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Download on the App Store"
        className="inline-flex h-13 items-center gap-3 rounded-full bg-(--g-brand) pl-5 pr-6 text-white shadow-[0_10px_30px_-10px_rgba(127,25,230,0.8)] transition-[background-color,transform] duration-200 ease-(--g-ease) hover:bg-(--g-brand-hover) active:scale-[0.98]"
      >
        <AppleIcon className="h-5 w-5" />
        <span className="flex flex-col items-start leading-none">
          <span className="text-[11px] text-white/75">{copy.appStoreEyebrow}</span>
          <span className="mt-1 text-[15px] font-semibold tracking-[-0.01em]">App Store</span>
        </span>
      </a>
      {isStoreLinkLive(STORE_LINKS.playStore) ? (
        <a
          href={STORE_LINKS.playStore}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Get it on Google Play"
          className="inline-flex h-13 items-center gap-3 rounded-full bg-(--g-fill-2) pl-5 pr-6 text-white ring-1 ring-(--g-hairline) ring-inset transition-colors duration-200 hover:bg-white/10"
        >
          <PlayIcon />
          <span className="flex flex-col items-start leading-none">
            <span className="text-[11px] text-(--g-text-2)">{copy.playStoreEyebrow}</span>
            <span className="mt-1 text-[15px] font-semibold tracking-[-0.01em]">Google Play</span>
          </span>
        </a>
      ) : null}
    </div>
  );
}

/** A section heading in the app's voice: large, sentence weight, tight tracking. */
export function SectionTitle({
  children,
  className,
  as: Tag = "h2",
}: {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <Tag
      className={cn(
        "text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-balance text-white",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
