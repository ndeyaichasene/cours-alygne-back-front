import { Course } from './course.model.js'
import { Module } from '../modules/module.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import type { UserRole } from '../users/user.model.js'

export interface CourseReader {
  userId: string
  role: UserRole
  emailVerifiedAt: Date | null
}

export async function getCourseReadAccess(courseId: string, actor?: CourseReader) {
  const course = await Course.findByPk(courseId)
  if (!course || course.status === 'ARCHIVE') return null

  const verified = Boolean(actor?.emailVerifiedAt)
  const canManage = verified && (
    actor?.role === 'admin' ||
    (actor?.role === 'teacher' && course.teacherId === actor.userId)
  )

  if (course.status !== 'PUBLIE' && !canManage) return null

  const enrollment = verified && actor?.role === 'learner'
    ? await Enrollment.findOne({ where: { courseId, userId: actor.userId } })
    : null

  const firstModule = await Module.findOne({
    where: { courseId },
    attributes: ['id'],
    order: [['position', 'ASC'], ['id', 'ASC']],
  })

  return {
    canViewAll: canManage || Boolean(enrollment),
    firstModuleId: firstModule?.id ?? null,
  }
}
