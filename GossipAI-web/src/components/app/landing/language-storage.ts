import { LANDING_LANGUAGES, type LandingLanguage } from "@/components/app/landing/content-types";

/**
 * The site language a visitor picked on the landing or support page. It is
 * kept in localStorage so other client components, such as the cookie
 * notice, can follow it; a same-tab change is announced with an event.
 */
export const LANDING_LANGUAGE_STORAGE_KEY = "gossipai-landing-language";
const LANDING_LANGUAGE_CHANGE_EVENT = "gossipai-landing-language-change";
const DEFAULT_LANDING_LANGUAGE: LandingLanguage = "en";

function isLandingLanguage(value: string | null): value is LandingLanguage {
  return value !== null && (LANDING_LANGUAGES as readonly string[]).includes(value);
}

export function readStoredLandingLanguage(): LandingLanguage {
  if (typeof window === "undefined") return DEFAULT_LANDING_LANGUAGE;
  try {
    const stored = window.localStorage.getItem(LANDING_LANGUAGE_STORAGE_KEY);
    return isLandingLanguage(stored) ? stored : DEFAULT_LANDING_LANGUAGE;
  } catch {
    return DEFAULT_LANDING_LANGUAGE;
  }
}

export function storeLandingLanguage(language: LandingLanguage) {
  try {
    window.localStorage.setItem(LANDING_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage can be unavailable; the event still updates this tab.
  }
  window.dispatchEvent(new Event(LANDING_LANGUAGE_CHANGE_EVENT));
}

export function subscribeToLandingLanguage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANDING_LANGUAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANDING_LANGUAGE_CHANGE_EVENT, callback);
  };
}

export function getServerLandingLanguage(): LandingLanguage {
  return DEFAULT_LANDING_LANGUAGE;
}
