import { z } from 'zod'

export const createModuleSchema = z.object({
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(10).nullable().optional(),
  position: z.number().int().min(1),
}).strict();

export const listModulesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateModuleInput = z.infer<typeof createModuleSchema>