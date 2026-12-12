"use client";

import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MIN_ADMIN_PASSWORD_LENGTH } from "../lib/adminAccountValidation";
import type { CreateAdminInput } from "../types";

const formSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(
        MIN_ADMIN_PASSWORD_LENGTH,
        `Password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters`,
      ),
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof formSchema>;

export interface AdminTeamFormProps {
  onSubmit: (value: CreateAdminInput) => void;
  loading?: boolean;
}

/** Owner create-admin form. */
export function AdminTeamForm({ onSubmit, loading }: AdminTeamFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  return (
    <form
      onSubmit={handleSubmit((values) =>
        onSubmit({
          name: values.name,
          email: values.email,
          password: values.password,
        }),
      )}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="admin-name">Name</Label>
        <Input id="admin-name" {...register("name")} />
        {errors.name && (
          <p className="text-destructive text-xs">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="admin-email">Email</Label>
        <Input id="admin-email" type="email" {...register("email")} />
        {errors.email && (
          <p className="text-destructive text-xs">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="admin-password">Temporary password</Label>
        <Input
          id="admin-password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
        {errors.password && (
          <p className="text-destructive text-xs">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="admin-confirm-password">Confirm password</Label>
        <Input
          id="admin-confirm-password"
          type="password"
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p className="text-destructive text-xs">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create admin"}
        </Button>
      </div>
    </form>
  );
}
