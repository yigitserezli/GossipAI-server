import type { Metadata } from "next";
import { RefundPageClient } from "@/components/app/legal/refund-page-client";

export const metadata: Metadata = {
  title: "İade Politikası",
  description: "Gossip AI abonelikleri ve uygulama içi satın alımlar için ödeme, iptal ve iade koşulları.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return <RefundPageClient />;
}
