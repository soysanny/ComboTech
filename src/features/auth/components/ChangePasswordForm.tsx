"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
import { useChangePassword } from "../hooks/useChangePassword";
import { changePasswordSchema, type ChangePasswordSchema } from "../schemas";

export function ChangePasswordForm() {
  const changePassword = useChangePassword();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordSchema>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ChangePasswordSchema) => {
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset();
    } catch {
      // Error surfaced by the hook's toast.
    }
  };

  const inputType = showPassword ? "text" : "password";

  return (
    <Card className="surface-glass max-w-xl">
      <CardHeader className="space-y-1">
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Update the password used to sign in to the admin dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            label="Current password"
            htmlFor="current-password"
            required
            error={errors.currentPassword?.message}
          >
            <div className="relative">
              <Input
                id="current-password"
                type={inputType}
                autoComplete="current-password"
                placeholder="Enter your current password"
                className="pr-10"
                aria-invalid={Boolean(errors.currentPassword)}
                {...register("currentPassword")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
                onClick={() => setShowPassword((show) => !show)}
                aria-label={showPassword ? "Hide passwords" : "Show passwords"}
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
            label="New password"
            htmlFor="new-password"
            required
            hint="At least 8 characters."
            error={errors.newPassword?.message}
          >
            <Input
              id="new-password"
              type={inputType}
              autoComplete="new-password"
              placeholder="Enter a new password"
              aria-invalid={Boolean(errors.newPassword)}
              {...register("newPassword")}
            />
          </FormField>

          <FormField
            label="Confirm new password"
            htmlFor="confirm-new-password"
            required
            error={errors.confirmPassword?.message}
          >
            <Input
              id="confirm-new-password"
              type={inputType}
              autoComplete="new-password"
              placeholder="Re-enter the new password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </FormField>

          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={changePassword.isPending}
          >
            {changePassword.isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Update password"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
