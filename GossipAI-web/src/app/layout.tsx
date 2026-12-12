import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AdminShortcutListener } from "@/components/app/admin-shortcut-listener";
import { AppProviders } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

const SITE_URL = "https://gossip-ai.site";
const SITE_NAME = "Gossip AI";
const APP_STORE_URL = "https://apps.apple.com/app/id6762066630";
const TITLE = "Gossip AI: Yapay zekâ ilişki koçu, ne yazacağını bil";
const DESCRIPTION =
  "Mesajı yapıştır, Gossip AI ne demek istediğini ve ne yazman gerektiğini söylesin. Crush, eski sevgili ve partner için yapay zekâ ilişki koçu. Ücretsiz indir.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "Gossip AI",
    "GossipAI",
    "yapay zekâ ilişki koçu",
    "ilişki tavsiyesi",
    "mesaj analizi",
    "ne yazmalıyım",
    "crush",
    "eski sevgili",
    "WhatsApp sohbet analizi",
    "AI relationship coach",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    locale: "tr_TR",
    alternateLocale: ["en_US", "de_DE", "fr_FR", "it_IT", "es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  appleWebApp: { title: SITE_NAME, statusBarStyle: "black-translucent" },
  itunes: { appId: "6762066630" },
  formatDetection: { telephone: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  category: "lifestyle",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  colorScheme: "dark",
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ["GossipAI", "Gossip AI app"],
      inLanguage: "tr",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/AppIcons/Assets.xcassets/AppIcon.appiconset/512.png`,
      sameAs: [APP_STORE_URL],
    },
    {
      "@type": "MobileApplication",
      name: SITE_NAME,
      url: SITE_URL,
      description: DESCRIPTION,
      operatingSystem: "iOS",
      applicationCategory: "LifestyleApplication",
      downloadUrl: APP_STORE_URL,
      installUrl: APP_STORE_URL,
      image: `${SITE_URL}/AppIcons/Assets.xcassets/AppIcon.appiconset/512.png`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

const headingFont = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-heading-editorial",
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body-editorial",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={cn("h-full antialiased font-sans", headingFont.variable, bodyFont.variable)}
    >
      <body className="min-h-full flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
        />
        <AppProviders>
          <AdminShortcutListener />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
