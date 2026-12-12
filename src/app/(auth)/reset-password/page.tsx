import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth";
import { Skeleton } from "@/components/shared/Skeleton";

export const metadata: Metadata = { title: "Set New Password" };

export default function ResetPasswordPage() {
  return (
    <section className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">New password</h1>
        <p className="text-muted-foreground text-sm">
          Choose a new password for your account.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </section>
  );
}
