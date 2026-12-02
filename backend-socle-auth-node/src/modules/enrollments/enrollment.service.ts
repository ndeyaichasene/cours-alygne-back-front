import { sequelize } from '../../database/sequelize.js'
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { Course } from '../courses/course.model.js'
import type { UserRole } from '../users/user.model.js'
import { EnrollmentRepository, type EnrollmentData, type IEnrollmentRepository } from './enrollment.repository.js'
import type { ListEnrollmentsQuery } from './enrollment.schema.js'

export interface EnrollmentActor { userId: string; role: UserRole }
export interface EnrollResult {
  count: number
  courseTitle: string
  enrollments: EnrollmentData[]
}

export class EnrollmentService {
  constructor(private readonly repository: IEnrollmentRepository = new EnrollmentRepository()) {}

  async selfEnroll(actor: EnrollmentActor, courseId: string) {
    if (actor.role !== 'learner') {
      throw new ForbiddenError("L'auto-inscription est réservée aux apprenants.")
    }
    const result = await this.registerStudents(actor, courseId, [actor.userId], true)
    return result.enrollments[0]!
  }

  async enrollStudent(actor: EnrollmentActor, courseId: string, userId: string) {
    const result = await this.enrollStudents(actor, courseId, [userId])
    return result.enrollments[0]!
  }

  async enrollStudentByEmail(actor: EnrollmentActor, courseId: string, email: string) {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      throw new ForbiddenError('Accès réservé aux enseignants et administrateurs.')
    }
    const course = await this.repository.findCourseById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    this.assertCanManage(actor, course)
    if (course.status !== 'PUBLIE') {
      throw new ConflictError('Les inscriptions sont ouvertes uniquement pour les cours publiés.')
    }
    const student = await this.repository.findStudentByEmail(email)
    if (!student) throw new NotFoundError('Aucun compte ne correspond à cette adresse e-mail.')
    return this.enrollStudent(actor, courseId, student.id)
  }

  enrollStudents(actor: EnrollmentActor, courseId: string, studentIds: string[]): Promise<EnrollResult> {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      throw new ForbiddenError('Accès réservé aux enseignants et administrateurs.')
    }
    return this.registerStudents(actor, courseId, studentIds, false)
  }

  private async registerStudents(actor: EnrollmentActor, courseId: string, studentIds: string[], selfEnrollment: boolean): Promise<EnrollResult> {
    return sequelize.transaction(async transaction => {
      const course = await this.repository.findCourseById(courseId, transaction)
      if (!course) throw new NotFoundError('Cours introuvable.')
      if (!selfEnrollment) this.assertCanManage(actor, course)
      if (course.status !== 'PUBLIE') {
        throw new ConflictError('Les inscriptions sont ouvertes uniquement pour les cours publiés.')
      }
      const uniqueStudentIds = [...new Set(studentIds)]
      if (uniqueStudentIds.length === 0) throw new BadRequestError('Au moins un apprenant doit être fourni.')
      const students = await this.repository.findStudentsByIds(uniqueStudentIds, transaction)
      if (students.length !== uniqueStudentIds.length) {
        throw new NotFoundError('Un ou plusieurs apprenants sont introuvables.')
      }
      if (students.some(student => student.role !== 'learner' || !student.isActive)) {
        throw new BadRequestError('Seuls des comptes apprenants actifs peuvent être inscrits.')
      }
      const existing = await this.repository.findExistingEnrollments(courseId, uniqueStudentIds, transaction)
      if (existing.length > 0) {
        throw new ConflictError('Un ou plusieurs apprenants sont déjà inscrits à ce cours.')
      }
      const enrollments = await this.repository.enrollStudents(courseId, uniqueStudentIds, transaction)
      return {
        count: enrollments.length, courseTitle: course.title,
        enrollments: enrollments.map(enrollment => enrollment.toSafeJSON()),
      }
    })
  }

  async listCourseEnrollments(actor: EnrollmentActor, courseId: string, query: ListEnrollmentsQuery) {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      throw new ForbiddenError('Accès réservé aux enseignants et administrateurs.')
    }
    const course = await this.repository.findCourseById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    this.assertCanManage(actor, course)
    return this.repository.listByCourse(courseId, query)
  }

  async listMine(actor: EnrollmentActor,query: ListEnrollmentsQuery) {
    const result = await this.repository.listByUser(
      actor.userId,
      query,
    )
    return result
  }

  async updateProgress(actor: EnrollmentActor, enrollmentId: string, lessonId: string, completed: boolean) {
    if (actor.role !== 'learner') {
      throw new ForbiddenError('La mise à jour de la progression est réservée aux apprenants.')
    }

    return sequelize.transaction(async transaction => {
      const enrollment = await this.repository.findEnrollmentById(enrollmentId, transaction)
      if (!enrollment) throw new NotFoundError('Inscription introuvable.')
      if (enrollment.userId !== actor.userId) {
        throw new ForbiddenError('Vous pouvez uniquement modifier votre propre progression.')
      }

      const courseId = await this.repository.findLessonCourseId(lessonId, transaction)
      if (courseId !== enrollment.courseId) {
        throw new NotFoundError('Leçon introuvable dans ce cours.')
      }

      const progress = await this.repository.saveProgress(enrollmentId, lessonId, completed, transaction)
      return progress.toSafeJSON()
    })
  }

    private assertCanManage(
    actor: EnrollmentActor,
    course: { teacherId: string },
  ): void {
    if (actor.role === 'admin') {
      return
    }

    if (
      actor.role === 'teacher' &&
      course.teacherId === actor.userId
    ) {
      return
    }

    throw new ForbiddenError(
      'Vous pouvez gérer les inscriptions uniquement pour vos propres cours.',
    )
  }
}
  
