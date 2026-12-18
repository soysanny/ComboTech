"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { authService } from "../services/authService";
import type { ResetPasswordInput } from "../types";

/** Sets a new password using a reset token from the emailed link. */
export function useResetPassword() {
  return useMutation({
    mutationFn: (input: ResetPasswordInput) => authService.resetPassword(input),
    onSuccess: () => {
      toast.success("Password updated. You can now sign in.");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Unable to reset password.");
    },
  });
}
