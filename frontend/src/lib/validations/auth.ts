import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
export type SignInFormValues = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  first_name: z.string().trim().min(1, "Enter your first name."),
  surname: z.string().trim().min(1, "Enter your surname."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
});
export type SignUpFormValues = z.infer<typeof signUpSchema>;
