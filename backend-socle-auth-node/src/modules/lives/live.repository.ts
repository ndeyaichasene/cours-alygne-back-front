import { Op, type Transaction } from 'sequelize'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { User } from '../users/user.model.js'
import {
  LiveParticipant,
  type LiveParticipantStatus,
  type LiveParticipantType,
  type LivePresentationStatus,
} from './live-participant.model.js'
import { LiveSession, type LiveAccessMode, type LiveSessionStatus } from './live-session.model.js'

export interface CreateLiveSessionRecord {
  id: string
  teacherId: string
  courseId: string | null
  title: string
  description: string | null
  slug: string
  accessMode: LiveAccessMode
  status: LiveSessionStatus
  livekitRoomName: string
  scheduledAt: Date | null
  scheduledEndAt?: Date | null
  maxParticipants?: number
}

export interface CreateLiveParticipantRecord {
  id: string
  liveSessionId: string
  userId: string | null
  displayName: string
  email: string | null
  participantType: LiveParticipantType
  status: LiveParticipantStatus
  presentationStatus: LivePresentationStatus
  ticketHash: string | null
  ticketExpiresAt: Date | null
  livekitIdentity: string
  admittedAt: Date | null
  rejectedAt: Date | null
}

export interface ILiveRepository {
  findCourseById(id: string, transaction?: Transaction): Promise<Course | null>
  isLearnerEnrolledInCourse(userId: string, courseId: string, transaction?: Transaction): Promise<boolean>
  createSession(data: CreateLiveSessionRecord, transaction?: Transaction): Promise<LiveSession>
  findSessionById(id: string, transaction?: Transaction): Promise<LiveSession | null>
  findSessionBySlug(slug: string): Promise<LiveSession | null>
  listSessionsForTeacher(teacherId: string, status?: LiveSessionStatus): Promise<LiveSession[]>
  listSessionsForLearner(userId: string, status?: LiveSessionStatus): Promise<LiveSession[]>
  listAllSessions(status?: LiveSessionStatus): Promise<LiveSession[]>
  isLearnerEnrolledWithTeacher(userId: string, teacherId: string, transaction?: Transaction): Promise<boolean>
  findParticipantById(id: string, transaction?: Transaction): Promise<LiveParticipant | null>
  findParticipantBySessionAndUser(
    liveSessionId: string,
    userId: string,
    transaction?: Transaction,
  ): Promise<LiveParticipant | null>
  findParticipantByTicketHash(
    ticketHash: string,
    transaction?: Transaction,
  ): Promise<LiveParticipant | null>
  createParticipant(
    data: CreateLiveParticipantRecord,
    transaction?: Transaction,
  ): Promise<LiveParticipant>
  listParticipantsBySession(liveSessionId: string): Promise<LiveParticipant[]>
  saveSession(session: LiveSession, transaction?: Transaction): Promise<LiveSession>
  saveParticipant(participant: LiveParticipant, transaction?: Transaction): Promise<LiveParticipant>
}

export class LiveRepository implements ILiveRepository {
  findCourseById(id: string, transaction?: Transaction): Promise<Course | null> {
    return Course.findByPk(id, { transaction })
  }

  async isLearnerEnrolledInCourse(userId: string, courseId: string, transaction?: Transaction): Promise<boolean> {
    return (await Enrollment.count({
      where: { userId, courseId }, transaction,
      include: [{ model: Course, as: 'course', attributes: [], required: true, where: { status: { [Op.ne]: 'ARCHIVE' } } }],
    })) > 0
  }

  createSession(data: CreateLiveSessionRecord, transaction?: Transaction): Promise<LiveSession> {
    return LiveSession.create(
      {
        ...data,
        startedAt: null,
        endedAt: null,
      },
      { transaction },
    )
  }

  findSessionById(id: string, transaction?: Transaction): Promise<LiveSession | null> {
    return LiveSession.findByPk(id, {
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name', 'email'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }],
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  findSessionBySlug(slug: string): Promise<LiveSession | null> {
    return LiveSession.findOne({
      where: { slug },
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }],
    })
  }

  listSessionsForTeacher(teacherId: string, status?: LiveSessionStatus): Promise<LiveSession[]> {
    return LiveSession.findAll({
      where: {
        teacherId,
        ...(status ? { status } : {}),
      },
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['createdAt', 'DESC']],
    })
  }

  async listSessionsForLearner(userId: string, status?: LiveSessionStatus): Promise<LiveSession[]> {
    const enrollments = await Enrollment.findAll({
      where: { userId },
      include: [{ model: Course, as: 'course', attributes: ['id', 'teacherId'], required: true, where: { status: { [Op.ne]: 'ARCHIVE' } } }],
    })

    const courses = enrollments.map(e => (e as Enrollment & { course?: Course }).course).filter((course): course is Course => Boolean(course))
    const courseIds = courses.map(course => course.id)
    const teacherIds = [...new Set(courses.map(course => course.teacherId))]
    const accessFilter = {
      [Op.or]: [
        { accessMode: { [Op.in]: ['public_direct', 'public_waiting_room'] } },
        ...(courseIds.length ? [{ courseId: { [Op.in]: courseIds } }] : []),
        // Compatibilité des séances créées avant le rattachement à un cours.
        ...(teacherIds.length ? [{ courseId: null, teacherId: { [Op.in]: teacherIds } }] : []),
      ],
    }

    return LiveSession.findAll({
      where: {
        ...accessFilter,
        ...(status ? { status } : {}),
      },
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['createdAt', 'DESC']],
    })
  }

  listAllSessions(status?: LiveSessionStatus): Promise<LiveSession[]> {
    return LiveSession.findAll({
      where: status ? { status } : undefined,
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['createdAt', 'DESC']],
    })
  }

  async isLearnerEnrolledWithTeacher(userId: string, teacherId: string, transaction?: Transaction): Promise<boolean> {
    const count = await Enrollment.count({
      transaction,
      where: { userId },
      include: [
        {
          model: Course,
          as: 'course',
          where: { teacherId },
          required: true,
        },
      ],
    })
    return count > 0
  }

  findParticipantById(id: string, transaction?: Transaction): Promise<LiveParticipant | null> {
    return LiveParticipant.findByPk(id, {
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  findParticipantBySessionAndUser(
    liveSessionId: string,
    userId: string,
    transaction?: Transaction,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: { liveSessionId, userId },
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  findParticipantByTicketHash(
    ticketHash: string,
    transaction?: Transaction,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: { ticketHash },
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  createParticipant(
    data: CreateLiveParticipantRecord,
    transaction?: Transaction,
  ): Promise<LiveParticipant> {
    return LiveParticipant.create(data, { transaction })
  }

  listParticipantsBySession(liveSessionId: string): Promise<LiveParticipant[]> {
    return LiveParticipant.findAll({
      where: { liveSessionId },
      order: [['createdAt', 'ASC']],
    })
  }

  saveSession(session: LiveSession, transaction?: Transaction): Promise<LiveSession> {
    return session.save({ transaction })
  }

  saveParticipant(
    participant: LiveParticipant,
    transaction?: Transaction,
  ): Promise<LiveParticipant> {
    return participant.save({ transaction })
  }
}
