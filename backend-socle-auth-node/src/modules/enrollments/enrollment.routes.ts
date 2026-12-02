import { Router } from 'express'
import { authenticate, authorize, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { EnrollmentController } from './enrollment.controller.js'
import {
  courseEnrollmentParamsSchema, enrollStudentBodySchema, lessonProgressParamsSchema,
  listEnrollmentsQuerySchema, updateLessonProgressBodySchema,
} from './enrollment.schema.js'

export const courseEnrollmentRouter = Router()


const verified = [authenticate, requireVerifiedEmail]
courseEnrollmentRouter.post('/:courseId/enroll', ...verified, authorize('learner'),
  validateParams(courseEnrollmentParamsSchema), asyncHandler(EnrollmentController.selfEnroll))
courseEnrollmentRouter.get('/:courseId/enrollments', ...verified, authorize('teacher', 'admin'),
  validateParams(courseEnrollmentParamsSchema), validateQuery(listEnrollmentsQuerySchema),
  asyncHandler(EnrollmentController.index))
courseEnrollmentRouter.post('/:courseId/enrollments', ...verified, authorize('teacher', 'admin'),
  validateParams(courseEnrollmentParamsSchema), validateBody(enrollStudentBodySchema),
  asyncHandler(EnrollmentController.create))

export const enrollmentRouter = Router()
enrollmentRouter.use(authenticate, requireVerifiedEmail)
enrollmentRouter.get('/me', validateQuery(listEnrollmentsQuerySchema), asyncHandler(EnrollmentController.mine))
enrollmentRouter.put('/:enrollmentId/lessons/:lessonId/progress', authorize('learner'),
  validateParams(lessonProgressParamsSchema), validateBody(updateLessonProgressBodySchema),
  asyncHandler(EnrollmentController.updateProgress))