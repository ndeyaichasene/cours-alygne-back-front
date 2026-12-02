import { z } from 'zod'

export const moduleIdParamsSchema = z.object({
  moduleId: z.string().uuid(),
});

export const createLessonSchema = z.object({
  title: z.string().trim().min(5).max(200),
  content: z.string().trim().min(10),
  video_url: z.string().trim().url().max(500).refine(
    value => /^https?:\/\//i.test(value),
    'Utilisez une URL HTTP ou HTTPS.',
  ).nullable().optional(),
  position: z.number().int().min(1),
}).strict();

export type CreateLessonInput = z.infer<typeof createLessonSchema>