import { randomUUID } from 'node:crypto'
import { Op, type Transaction } from 'sequelize'
import { Course } from '../courses/course.model.js'
import { Lesson } from '../lessons/lesson.model.js'
import { Module } from '../modules/module.model.js'
import { User } from '../users/user.model.js'
import { Enrollment } from './enrollment.model.js'
import { LessonProgress } from './lesson-progress.model.js'
import type { ListEnrollmentsQuery } from './enrollment.schema.js'

export type EnrollmentData = ReturnType<Enrollment['toSafeJSON']>
export type ProgressData = ReturnType<LessonProgress['toSafeJSON']>
export interface EnrolledStudentData extends EnrollmentData {
  user: Pick<User, 'id' | 'name' | 'email' | 'role'>
}
export interface MyEnrollmentData extends EnrollmentData {
  course: ReturnType<Course['toSafeJSON']>
  lessonProgress: ProgressData[]
}
export interface EnrollmentPage<T> { rows: T[]; count: number }

export interface IEnrollmentRepository {
  findStudentByEmail(email: string): Promise<User | null>
  findCourseById(courseId: string, transaction?: Transaction): Promise<Course | null>
  findStudentsByIds(studentIds: string[], transaction?: Transaction): Promise<User[]>
  findExistingEnrollments(courseId: string, studentIds: string[], transaction?: Transaction): Promise<Enrollment[]>
  enrollStudents(courseId: string, studentIds: string[], transaction: Transaction): Promise<Enrollment[]>
  listByCourse(courseId: string, query: ListEnrollmentsQuery): Promise<EnrollmentPage<EnrolledStudentData>>
  listByUser(userId: string, query: ListEnrollmentsQuery): Promise<EnrollmentPage<MyEnrollmentData>>
  findEnrollmentById(id: string, transaction: Transaction): Promise<Enrollment | null>
  findLessonCourseId(lessonId: string, transaction: Transaction): Promise<string | null>
  saveProgress(enrollmentId: string, lessonId: string, completed: boolean, transaction: Transaction): Promise<LessonProgress>
  countLessonsByCourse(courseId: string): Promise<number>
}

export class EnrollmentRepository implements IEnrollmentRepository {
  findStudentByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email: email.trim().toLowerCase() } })
  }

  findCourseById(courseId: string, transaction?: Transaction): Promise<Course | null> {

    return Course.findByPk(courseId, {
      transaction, ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  findStudentsByIds(studentIds: string[], transaction?: Transaction): Promise<User[]> {
    return User.findAll({ where: { id: { [Op.in]: studentIds } }, transaction })
  }

  findExistingEnrollments(courseId: string, studentIds: string[], transaction?: Transaction): Promise<Enrollment[]> {
    return Enrollment.findAll({ where: { courseId, userId: { [Op.in]: studentIds } }, transaction })
  }

  enrollStudents(courseId: string, studentIds: string[], transaction: Transaction): Promise<Enrollment[]> {
      const now = new Date()
    return Enrollment.bulkCreate(
      studentIds.map(userId => ({ id: randomUUID(), userId, courseId ,createdAt: now,updatedAt: now})),
      { transaction, validate: true },
    )
  }

  async listByCourse(courseId: string, query: ListEnrollmentsQuery): Promise<EnrollmentPage<EnrolledStudentData>> {
    const result = await Enrollment.findAndCountAll({
      where: { courseId },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'role'], required: true }],
      order: [['createdAt', 'DESC'], ['id', 'ASC']],
      limit: query.per_page, offset: (query.page - 1) * query.per_page, distinct: true,
    })
    return {
      count: result.count,
      rows: result.rows.map(enrollment => {
        const user = enrollment.get('user') as User
        return {
          ...enrollment.toSafeJSON(),
          user: { id: user.id, name: user.name, email: user.email, role: user.role },
        }
      }),
    }
  }

  async listByUser(userId: string, query: ListEnrollmentsQuery): Promise<EnrollmentPage<MyEnrollmentData>> {
    const result = await Enrollment.findAndCountAll({
      where: { userId },
      include: [
        { model: Course, as: 'course', required: true },
        { model: LessonProgress, as: 'lessonProgress', separate: true, order: [['lessonId', 'ASC']] },
      ],
      order: [['createdAt', 'DESC'], ['id', 'ASC']],
      limit: query.per_page, offset: (query.page - 1) * query.per_page, distinct: true,
    })
    return {
      count: result.count,
      rows: result.rows.map(enrollment => ({
        ...enrollment.toSafeJSON(),
        course: (enrollment.get('course') as Course).toSafeJSON(),
        lessonProgress: ((enrollment.get('lessonProgress') as LessonProgress[]) ?? [])
          .map(progress => progress.toSafeJSON()),
      })),
    }
  }

  findEnrollmentById(id: string, transaction: Transaction): Promise<Enrollment | null> {

    return Enrollment.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
  }

  async findLessonCourseId(lessonId: string, transaction: Transaction): Promise<string | null> {
    const lesson = await Lesson.findByPk(lessonId, {
      attributes: ['id'],
      include: [{ model: Module, as: 'module', attributes: ['courseId'], required: true }],
      transaction,
    })
    return lesson ? (lesson.get('module') as Module).courseId : null
  }

  async saveProgress(enrollmentId: string, lessonId: string, completed: boolean, transaction: Transaction): Promise<LessonProgress> {
    const progress = await LessonProgress.findOne({ where: { enrollmentId, lessonId }, transaction })
    if (progress) {

      if (progress.completed === completed) return progress
      return progress.update({ completed, completedAt: completed ? new Date() : null }, { transaction })
    }
    return LessonProgress.create({
      id: randomUUID(), enrollmentId, lessonId, completed, completedAt: completed ? new Date() : null,
    }, { transaction })
  }

  countLessonsByCourse(courseId: string): Promise<number> {
    return Lesson.count({
      distinct: true,
      col: 'id',
      include: [
        {
          model: Module,
          as: 'module',
          attributes: [],
          required: true,
          where: { courseId },
        },
      ],
    })
  }
}