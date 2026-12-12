"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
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

/**
 * Plays the chat preview's little scene (the question, Gossip AI typing,
 * then the read) once the phone is on screen. Until JS arms it the scene is
 * simply shown complete, so nothing depends on the script running.
 */
function useChatScene() {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.85) {
      element.dataset.scene = "play";
      return;
    }

    element.dataset.scene = "armed";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        element.style.setProperty("--gai-intro", "0ms");
        element.dataset.scene = "play";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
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

/**
 * A still of the app's chat screen, drawn in markup so it stays sharp and
 * speaks the visitor's language. The exchange is an illustration of how a
 * reply reads, not a real user's conversation.
 */
export function ChatPreview({ copy }: { copy: LandingCopy }) {
  const demo = copy.demo;
  const initial = demo.name.charAt(0);
  const sceneRef = useChatScene();

  return (
    <figure
      ref={(node: HTMLElement | null) => {
        sceneRef.current = node;
      }}
      aria-label={demo.caption}
      className="gai-chat relative mx-auto w-full max-w-[380px] overflow-hidden rounded-[44px] bg-[#0b0a0d] p-2 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9),0_30px_80px_-40px_rgba(127,25,230,0.55)] ring-1 ring-white/10"
    >
      <div className="relative overflow-hidden rounded-[36px] bg-[radial-gradient(120%_45%_at_50%_0%,rgba(127,25,230,0.18),transparent_70%),#0a0a0a]">
        <div className="flex items-center justify-between px-7 pt-4 text-[13px] font-semibold text-white">
          <span className="gai-tabular">09:41</span>
          <span aria-hidden="true" className="h-[22px] w-[84px] rounded-full bg-black" />
          <span aria-hidden="true" className="flex items-center gap-1">
            <span className="h-2.5 w-4 rounded-[3px] bg-white/85" />
          </span>
        </div>

        <div className="flex items-center gap-3 px-5 pb-3 pt-5">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 place-items-center rounded-full bg-[#3a1d34] text-[15px] font-semibold text-[#f3a6d8]"
          >
            {initial}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">{demo.name}</span>
            <span className="text-[13px] text-(--g-text-2)">Gossip AI</span>
          </span>
        </div>
        <div className="mx-5 h-px bg-(--g-hairline)" />

        <div className="space-y-5 px-5 pb-5 pt-8">
          <p
            className="gai-seq ml-auto w-fit max-w-[82%] rounded-[22px] rounded-br-md bg-[#2a2230] px-4 py-3 text-[15px] leading-[1.4] text-white"
            style={enterStyle(380)}
          >
            {demo.user}
          </p>

          <div className="space-y-3">
            <span className="gai-seq flex items-center gap-2 text-[13px] font-semibold text-(--g-text-2)" style={enterStyle(900)}>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/[0.07]">
                <Sparkles className="h-3.5 w-3.5 text-[#f3a6d8]" aria-hidden="true" />
              </span>
              Gossip AI
            </span>
            <div className="relative">
              <span aria-hidden="true" className="gai-typing absolute left-0 top-0" style={enterStyle(980)}>
                <span />
                <span />
                <span />
              </span>
              <p className="gai-seq text-[15px] leading-[1.5] text-white/92" style={enterStyle(2150)}>
                {demo.read}
              </p>
              <p
                className="gai-seq mt-3 rounded-2xl bg-white/[0.045] px-4 py-3 text-[15px] leading-[1.45] text-white ring-1 ring-(--g-hairline) ring-inset"
                style={enterStyle(2450)}
              >
                “{demo.draft}”
              </p>
              <p className="gai-seq mt-3 text-[15px] leading-[1.5] text-white/92" style={enterStyle(2750)}>
                {demo.after}
              </p>
            </div>
          </div>
        </div>

        <div className="px-3 pb-3">
          <div className="flex h-12 items-center justify-between rounded-full bg-white/[0.05] pl-5 pr-1.5 ring-1 ring-(--g-hairline) ring-inset">
            <span className="text-[15px] text-(--g-text-3)">{demo.composer}</span>
            <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08]">
              <svg viewBox="0 0 16 16" className="h-4 w-4 text-white/60" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </figure>
  );
}
