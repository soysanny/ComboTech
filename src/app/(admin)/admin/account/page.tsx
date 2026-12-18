import type { Metadata } from "next";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { ChangePasswordForm } from "@/features/auth";

export const metadata: Metadata = { title: "Account" };

export default function AdminAccountPage() {
  return (
    <AdminPageShell
      title="Account"
      description="Manage your admin account security."
    >
      <ChangePasswordForm />
    </AdminPageShell>
  );
}
