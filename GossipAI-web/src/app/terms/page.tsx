import type { Metadata } from "next";
import { TermsPageClient } from "@/components/app/legal/terms-page-client";

export const metadata: Metadata = {
  title: "Kullanım Şartları",
  description: "Gossip AI'yi kullanırken geçerli olan şartlar ve koşullar.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <TermsPageClient />;
}
