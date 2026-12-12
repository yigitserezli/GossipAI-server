import type { Metadata } from "next";
import { DataDeletionPageClient } from "@/components/app/legal/data-deletion-page-client";

export const metadata: Metadata = {
  title: "Veri Silme Talebi",
  description: "Gossip AI hesabını ve ona bağlı verileri silme talebi.",
  alternates: { canonical: "/data-deletion" },
};

export default function DataDeletionPage() {
  return <DataDeletionPageClient />;
}
