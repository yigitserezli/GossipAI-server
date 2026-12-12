import type { Metadata } from "next";
import { CookiePageClient } from "@/components/app/legal/cookie-page-client";

export const metadata: Metadata = {
  title: "Çerez Politikası",
  description: "gossip-ai.site üzerinde çerezleri ve benzer tarayıcı teknolojilerini nasıl kullandığımız.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return <CookiePageClient />;
}
