import type { Metadata } from "next";
import { AdminTeamContent } from "@/features/admin";

export const metadata: Metadata = { title: "Admins" };

export default function AdminTeamPage() {
  return <AdminTeamContent />;
}
