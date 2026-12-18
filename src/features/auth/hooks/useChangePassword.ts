"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { authService } from "../services/authService";
import type { ChangePasswordInput } from "../types";

/** Changes the signed-in user's password. */
export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      authService.changePassword(input),
    onSuccess: () => {
      toast.success("Password updated.");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Unable to change password.");
    },
  });
}
