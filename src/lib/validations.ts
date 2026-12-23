import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createSpaceSchema = z.object({
  name: z.string().min(1, "Space name is required").max(100),
  description: z.string().max(500).optional(),
});

export const askQuestionSchema = z.object({
  spaceId: z.string().min(1),
  // The client sends an explicit `null` (not just a missing key) before the
  // first message in a conversation, so this must accept both.
  conversationId: z.string().min(1).nullish(),
  question: z.string().min(1, "Ask something first").max(2000),
});

export const ALLOWED_MIME_TYPES = ["text/plain", "text/markdown", "application/pdf"] as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
