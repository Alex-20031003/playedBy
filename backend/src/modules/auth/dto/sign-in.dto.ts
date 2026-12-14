import { z } from 'zod';

export const signInSchema = z.object({
  identifier: z.string().trim().min(1).max(254).toLowerCase(),
  password: z.string().min(1),
});

export type SignInDto = z.infer<typeof signInSchema>;
