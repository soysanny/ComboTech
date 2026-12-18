"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, ShieldAlert } from "lucide-react";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROUTES } from "@/constants/routes";
import { useResetPassword } from "../hooks/useResetPassword";
import { resetPasswordSchema, type ResetPasswordSchema } from "../schemas";

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const reset = useResetPassword();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: ResetPasswordSchema) => {
    if (!token) return;
    try {
      await reset.mutateAsync({ token, password: values.password });
      router.replace(ROUTES.login);
    } catch {
      // Error surfaced by the hook's toast.
    }
  };

  if (!token) {
    return (
      <Card className="surface-glass">
        <CardHeader className="space-y-1">
          <div className="bg-destructive/10 text-destructive mb-2 inline-flex size-10 items-center justify-center rounded-full">
            <ShieldAlert className="size-5" />
          </div>
          <CardTitle>Invalid reset link</CardTitle>
          <CardDescription>
            This password reset link is missing its token. Request a new one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href={ROUTES.forgotPassword}>Request a new link</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="surface-glass">
      <CardHeader className="space-y-1">
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>
          Choose a new password for your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            label="New password"
            htmlFor="reset-password"
            required
            hint="At least 8 characters."
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter a new password"
                className="pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
                onClick={() => setShowPassword((show) => !show)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
          </FormField>

          <FormField
            label="Confirm password"
            htmlFor="reset-confirm-password"
            required
            error={errors.confirmPassword?.message}
          >
            <Input
              id="reset-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter the new password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={reset.isPending}>
            {reset.isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update password"
            )}
          </Button>

          <p className="text-muted-foreground text-center text-sm">
            <Link
              href={ROUTES.login}
              className="text-primary font-medium hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
