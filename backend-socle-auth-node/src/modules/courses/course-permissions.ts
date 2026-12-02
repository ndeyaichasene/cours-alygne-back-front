import type { Course } from './course.model.js'
import type { UserRole } from '../users/user.model.js'

export function canManageCourse(course: Pick<Course, 'teacherId'>, actorId: string, role: UserRole): boolean {
  return role === 'admin' || (role === 'teacher' && course.teacherId === actorId)
}
