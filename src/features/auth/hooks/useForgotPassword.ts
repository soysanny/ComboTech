"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { authService } from "../services/authService";
import type { ForgotPasswordInput } from "../types";

/** Requests a password-reset email. The UI shows a generic confirmation. */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) =>
      authService.forgotPassword(input),
    onSuccess: () => {
      toast.success("If that email exists, a reset link has been sent.");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Unable to send reset email.");
    },
  });
}
