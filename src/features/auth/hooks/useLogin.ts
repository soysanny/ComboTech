"use client";

import { useMutation } from "@tanstack/react-query";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import { toast } from "@/lib/toast";
import { authService } from "../services/authService";
import type { LoginInput } from "../types";

/**
 * Login mutation. On success only the user is stored in Redux; the signed
 * session lives in the httpOnly `token` cookie issued by the login API route
 * (used by both the proxy guard and the API routes).
 */
export function useLogin() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: (data) => {
      dispatch(setCredentials({ user: data.user }));
      toast.success("Signed in successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Sign in failed. Please try again.");
    },
  });
}
