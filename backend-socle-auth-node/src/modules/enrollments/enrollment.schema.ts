import { z } from 'zod'

const uuid = z.string().uuid('Un ID valide est obligatoire.')
export const courseEnrollmentParamsSchema = z.object({ courseId: uuid })
export const enrollStudentBodySchema = z.object({
  userId: uuid.optional(),
  email: z.string().trim().toLowerCase().email().max(190).optional(),
}).strict().refine(
  data => Boolean(data.userId) !== Boolean(data.email),
  { message: 'Fournissez soit userId, soit email.' },
)
export const listEnrollmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
})
export const lessonProgressParamsSchema = z.object({ enrollmentId: uuid, lessonId: uuid })
export const updateLessonProgressBodySchema = z.object({ completed: z.boolean() }).strict()

export const enrollStudentsParamsSchema = z.object({ idCourse: uuid })
export const enrollStudentsBodySchema = z.object({
  idCourse: uuid.optional(),
  idStudents: z.array(uuid).min(1).max(100),
}).strict()

export type CourseEnrollmentParams = z.infer<typeof courseEnrollmentParamsSchema>
export type EnrollStudentBody = z.infer<typeof enrollStudentBodySchema>
export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuerySchema>
export type LessonProgressParams = z.infer<typeof lessonProgressParamsSchema>
export type UpdateLessonProgressBody = z.infer<typeof updateLessonProgressBodySchema>
export type EnrollStudentsParams = z.infer<typeof enrollStudentsParamsSchema>
export type EnrollStudentsBody = z.infer<typeof enrollStudentsBodySchema>