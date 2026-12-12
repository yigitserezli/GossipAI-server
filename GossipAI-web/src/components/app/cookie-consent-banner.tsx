"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { TRANSLATIONS } from "@/components/app/landing/content";
import {
  getServerLandingLanguage,
  readStoredLandingLanguage,
  subscribeToLandingLanguage,
} from "@/components/app/landing/language-storage";

const COOKIE_CONSENT_STORAGE_KEY = "gossipai-cookie-consent";
const COOKIE_CONSENT_VALUE = "accepted-essential-v1";
const COOKIE_CONSENT_CHANGE_EVENT = "gossipai-cookie-consent-change";
let inMemoryConsentValue = "";

function getCookieConsentSnapshot() {
  if (typeof window === "undefined") {
    return COOKIE_CONSENT_VALUE;
  }

  try {
    return window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) ?? inMemoryConsentValue;
  } catch {
    return inMemoryConsentValue || COOKIE_CONSENT_VALUE;
  }
}

function subscribeToCookieConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, callback);
  };
}

export function CookieConsentBanner() {
  const consentValue = useSyncExternalStore(
    subscribeToCookieConsent,
    getCookieConsentSnapshot,
    () => COOKIE_CONSENT_VALUE,
  );
  const language = useSyncExternalStore(
    subscribeToLandingLanguage,
    readStoredLandingLanguage,
    getServerLandingLanguage,
  );
  const copy = TRANSLATIONS[language] ?? TRANSLATIONS.en;
  const pathname = usePathname();
  // The admin panel is staff-only; the visitor notice would cover its controls.
  const isVisible = consentValue !== COOKIE_CONSENT_VALUE && !pathname?.startsWith("/admin");

  const acceptConsent = () => {
    inMemoryConsentValue = COOKIE_CONSENT_VALUE;

    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, COOKIE_CONSENT_VALUE);
    } catch {
      // If browser storage is unavailable, still let the user dismiss the notice for this session.
    }

    window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
  };

  if (!isVisible) {
    return null;
  }

  return (
    <section
      lang={language}
      aria-label={copy.cookieNotice.region}
      className="fixed inset-x-0 bottom-0 z-[80] px-4 pb-4 sm:px-6 sm:pb-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-[24px] bg-[rgba(20,17,24,0.92)] p-5 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 ring-inset backdrop-blur-xl md:flex-row md:items-center md:justify-between">
        <div className="flex gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#c792ff]">
            <Cookie className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{copy.cookieNotice.title}</h2>
            <p className="max-w-3xl text-[13px] leading-[1.55] text-[#a99dbb]">
              {copy.cookieNotice.body}
            </p>
            <Link href="/cookies" className="inline-flex text-[13px] font-semibold text-[#c792ff] hover:text-white">
              {copy.footerCookies}
            </Link>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end md:self-auto">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-full border-0 bg-white/[0.08] px-5 text-white ring-1 ring-white/10 ring-inset hover:bg-white/[0.14] hover:text-white"
            onClick={acceptConsent}
          >
            {copy.cookieNotice.accept}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="rounded-full text-[#a99dbb] hover:bg-white/[0.08] hover:text-white"
            onClick={acceptConsent}
            aria-label={copy.cookieNotice.close}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
