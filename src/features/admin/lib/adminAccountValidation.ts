import { z } from "zod";

export const MIN_ADMIN_PASSWORD_LENGTH = 8;

/** Server-side validation for creating an admin account. */
export const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(
      MIN_ADMIN_PASSWORD_LENGTH,
      `Password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters`,
    ),
});

export type CreateAdminSchema = z.infer<typeof createAdminSchema>;
