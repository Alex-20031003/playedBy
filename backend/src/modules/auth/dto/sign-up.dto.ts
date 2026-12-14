import { z } from 'zod';

export const signUpSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/),
  email: z.email().max(254).trim().toLowerCase(),
  password: z.string().min(8).max(128),
});

export type SignUpDto = z.infer<typeof signUpSchema>;
