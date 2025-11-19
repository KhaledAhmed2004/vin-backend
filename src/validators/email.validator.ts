import { z } from "zod";

export const emailRequestSchema = z.object({
    email: z.string().email(),
    vinNumber: z.string().min(17).max(17),
    reportData: z.object({}).passthrough(),
  });