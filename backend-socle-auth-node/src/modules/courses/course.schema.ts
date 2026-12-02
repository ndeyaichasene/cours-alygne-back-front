import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const createCourseSchema = z.object({
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(10).nullable().optional(),
  category: z.enum(['dev', 'data', 'other']).optional().default('other'),
});

export const updateCourseSchema = z.object({
  title: z.string().trim().min(5).max(200).optional(),
  description: z.string().trim().min(10).nullable().optional(),
  category: z.enum(['dev', 'data', 'other']).optional(),
}).strict().refine(
  data => data.title !== undefined || data.description !== undefined || data.category !== undefined,
  {
    message: 'Vous devez fournir au moins un champ à modifier.',
  }
);

export const listCoursesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
});

export const testCoursesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(51).default(1),
  search: z.string().trim().optional(),
});

export type ListCoursesInput = {page: number, perPage: number, search?: string}

export type UpdateCourseInput = z.infer<typeof updateCourseSchema>
export type CreateCourseInput = z.infer<typeof createCourseSchema>