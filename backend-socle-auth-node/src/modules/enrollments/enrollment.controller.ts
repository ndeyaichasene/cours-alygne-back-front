import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { BadRequestError } from '../../shared/errors.js'
import { EnrollmentService } from './enrollment.service.js'
import type {
  CourseEnrollmentParams,
  EnrollStudentBody,
  EnrollStudentsBody,
  EnrollStudentsParams,
  LessonProgressParams,
  ListEnrollmentsQuery,
  UpdateLessonProgressBody,
} from './enrollment.schema.js'

const service = new EnrollmentService()

function pagination(query: ListEnrollmentsQuery, total: number) {
  return {
    page: query.page,
    per_page: query.per_page,
    total,
    total_pages: Math.ceil(total / query.per_page),
  }
}

export const EnrollmentController = {
  async selfEnroll(req: Request, res: Response) {
    const { courseId } = req.validated!.params as CourseEnrollmentParams

    const enrollment = await service.selfEnroll(req.auth!, courseId)

    return sendSuccess(res, enrollment, 201)
  },

  async index(req: Request, res: Response) {
    const { courseId } = req.validated!.params as CourseEnrollmentParams
    const query = req.validated!.query as ListEnrollmentsQuery

    const result = await service.listCourseEnrollments(
      req.auth!,
      courseId,
      query,
    )

    return sendSuccess(
      res,
      result.rows,
      200,
      pagination(query, result.count),
    )
  },

  async create(req: Request, res: Response) {
    const { courseId } = req.validated!.params as CourseEnrollmentParams
    const body = req.validated!.body as EnrollStudentBody

    const enrollment = body.email
      ? await service.enrollStudentByEmail(
          req.auth!,
          courseId,
          body.email,
        )
      : await service.enrollStudent(
          req.auth!,
          courseId,
          body.userId!,
        )

    return sendSuccess(res, enrollment, 201)
  },

  async mine(req: Request, res: Response) {
    const query = req.validated!.query as ListEnrollmentsQuery
    const result = await service.listMine(req.auth!, query)

    return sendSuccess(
      res,
      result.rows,
      200,
      pagination(query, result.count),
    )
  },

  async updateProgress(req: Request, res: Response) {
    const { enrollmentId, lessonId } =
      req.validated!.params as LessonProgressParams

    const { completed } =
      req.validated!.body as UpdateLessonProgressBody

    const progress = await service.updateProgress(
      req.auth!,
      enrollmentId,
      lessonId,
      completed,
    )

    return sendSuccess(res, progress)
  },

  async enroll(req: Request, res: Response) {
    const { idCourse } = req.validated!.params as EnrollStudentsParams
    const body = req.validated!.body as EnrollStudentsBody

    if (body.idCourse !== undefined && body.idCourse !== idCourse) {
      throw new BadRequestError(
        "L'identifiant du body doit correspondre au cours de l'URL.",
      )
    }

    const result = await service.enrollStudents(
      req.auth!,
      idCourse,
      body.idStudents,
    )

    return res.status(200).json({
      success: true,
      message: `${result.count} étudiant(s) ajouté(s) au cours ${result.courseTitle}`,
    })
  },
}