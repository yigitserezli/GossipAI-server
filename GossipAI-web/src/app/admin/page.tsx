import type { Metadata } from "next";
import { AdminGate } from "@/components/app/admin-gate";

export const metadata: Metadata = {
  title: "Yönetim paneli",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminGate />;
}
