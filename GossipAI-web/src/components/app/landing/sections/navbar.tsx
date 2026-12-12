"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Globe } from "lucide-react";
import { STORE_LINKS } from "@/config/store-links";
import {
  LANDING_LANGUAGES,
  LANDING_LANGUAGE_LABELS,
  type LandingCopy,
  type LandingLanguage,
} from "@/components/app/landing/content";
import { cn } from "@/lib/utils";

const HEADER_LINKS: Array<{
  href: string;
  key: "features" | "plans" | "howItWorks";
}> = [
  { href: "#features", key: "features" },
  { href: "#how-it-works", key: "howItWorks" },
  { href: "#plans", key: "plans" },
];

export function LandingNavbar({
  copy,
  language,
  onLanguageChange,
  sectionHrefPrefix = "",
}: {
  copy: LandingCopy;
  language: LandingLanguage;
  onLanguageChange: (value: LandingLanguage) => void;
  sectionHrefPrefix?: string;
}) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "gai-enter-nav sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ease-(--g-ease)",
        isScrolled
          ? "bg-[rgba(10,10,10,0.72)] shadow-[inset_0_-1px_0_var(--g-hairline)] backdrop-blur-xl backdrop-saturate-150"
          : "bg-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg">
          <Image
            src="/AppIcons/Assets.xcassets/AppIcon.appiconset/60.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-[8px]"
            priority
          />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em] text-white">Gossip AI</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {HEADER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={`${sectionHrefPrefix}${item.href}`}
              className="text-[14px] text-(--g-text-2) transition-colors hover:text-white"
            >
              {copy[item.key]}
            </Link>
          ))}
          <Link href="/support" className="text-[14px] text-(--g-text-2) transition-colors hover:text-white">
            {copy.support}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex h-9 items-center gap-1.5 rounded-full px-2.5 text-(--g-text-2) transition-colors hover:text-white">
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Language</span>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LandingLanguage)}
              className="cursor-pointer appearance-none bg-transparent pr-4 text-[13px] text-inherit outline-none [&>option]:bg-[#16101f] [&>option]:text-white"
              aria-label="Language"
            >
              {LANDING_LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {LANDING_LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5" aria-hidden="true" />
          </label>
          <a
            href={STORE_LINKS.appStore}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center rounded-full bg-white/[0.08] px-4 text-[13px] font-semibold text-white ring-1 ring-(--g-hairline) ring-inset transition-colors hover:bg-white/[0.13]"
          >
            {copy.download}
          </a>
        </div>
      </nav>
    </header>
  );
}
