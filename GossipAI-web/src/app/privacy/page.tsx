import type { Metadata } from "next";
import { PrivacyPageClient } from "@/components/app/legal/privacy-page-client";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description: "Gossip AI kişisel verilerini nasıl toplar, kullanır ve korur.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <PrivacyPageClient />;
}
