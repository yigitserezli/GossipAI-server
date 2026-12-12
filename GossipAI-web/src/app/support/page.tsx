import type { Metadata } from "next";
import { SupportPageClient } from "@/components/app/support-page-client";

export const metadata: Metadata = {
  title: "Destek",
  description: "Gossip AI sık sorulan sorular ve destek talebi formu.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return <SupportPageClient />;
}
