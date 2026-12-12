/**
 * Store download URLs. The App Store listing is live; the Google Play value
 * stays a placeholder until the Android listing is published, and the site
 * hides the Google Play button while it is one.
 */
export const STORE_LINKS = {
  appStore: "https://apps.apple.com/app/id6762066630",
  /** https://play.google.com/store/apps/details?id=com.alperovic.GossipAI once published. */
  playStore: "#",
} as const;

export function isStoreLinkLive(href: string) {
  return href.startsWith("https://");
}
