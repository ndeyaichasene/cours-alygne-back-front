import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Transaction } from 'sequelize'
import { env } from '../../config/env.js'
import { sequelize } from '../../database/sequelize.js'
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../shared/errors.js'
import { UserRepository, type IUserRepository } from '../users/user.repository.js'
import type { UserRole } from '../users/user.model.js'
import type { LiveParticipant } from './live-participant.model.js'
import type { LiveSession, LiveSessionStatus } from './live-session.model.js'
import { LiveRepository, type ILiveRepository } from './live.repository.js'
import type { CreateLiveInput, PublicJoinInput } from './live.schema.js'
import { LiveKitService, type ILiveKitService } from './livekit.service.js'
import { LIVE_DEFAULT_CAPACITY } from './live.constants.js'

export interface LiveActor {
  userId: string
  email: string
  role: UserRole
  emailVerifiedAt: Date | null
}
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
function slugifyTitle(title: string): string {
  const base = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  return `${base || 'live'}-${randomBytes(12).toString('hex')}`
}

export class LiveService {
  constructor(
    private readonly lives: ILiveRepository = new LiveRepository(),
    private readonly users: IUserRepository = new UserRepository(),
    private readonly livekit: ILiveKitService = new LiveKitService(),
    private readonly runInTransaction: <T>(fn: (transaction: Transaction) => Promise<T>) => Promise<T> = fn => sequelize.transaction(fn),
  ) {}

  private assertTeacherVerified(actor: LiveActor): void {
    if (actor.role !== 'teacher') throw new ForbiddenError('Seul un professeur peut gérer un live.')
    if (!actor.emailVerifiedAt) throw new ForbiddenError('Vérifiez votre adresse email avant de continuer.', 'EMAIL_NOT_VERIFIED')
  }
  private assertOwnerTeacher(session: LiveSession, actor: LiveActor): void {
    this.assertTeacherVerified(actor)
    if (session.teacherId !== actor.userId) throw new ForbiddenError('Vous n’êtes pas le professeur propriétaire de ce live.')
  }
 private assertNotEnded(session: LiveSession): void {
  if (session.status === 'ended') {
    throw new ConflictError(
      'Ce live est terminé.',
      undefined,
      'LIVE_ENDED',
    )
  }

  const start = session.scheduledAt?.getTime() ?? NaN
  const end = session.scheduledEndAt?.getTime() ?? NaN

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    throw new ForbiddenError(
      'Les horaires de ce live doivent être définis par le professeur.',
      'LIVE_SCHEDULE_REQUIRED',
    )
  }

  const now = Date.now()

  if (now < start) {
    throw new ConflictError(
      'Ce live n’est pas encore accessible : son heure de début n’est pas arrivée.',
      undefined,
      'LIVE_TOO_EARLY',
    )
  }

  if (now >= end) {
    throw new ForbiddenError(
      'Ce live n’est plus accessible : son heure de fin est dépassée.',
      'LIVE_SCHEDULE_ENDED',
    )
  }
}
  private isEnrolledInLive(userId: string, session: LiveSession, transaction?: Transaction): Promise<boolean> {
    return session.courseId
      ? this.lives.isLearnerEnrolledInCourse(userId, session.courseId, transaction)
      : this.lives.isLearnerEnrolledWithTeacher(userId, session.teacherId, transaction)
  }
  private async assertCourseManageable(courseId: string, actor: LiveActor, transaction?: Transaction) {
    const course = await this.lives.findCourseById(courseId, transaction)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (course.teacherId !== actor.userId) throw new ForbiddenError('Vous pouvez programmer un live uniquement pour vos propres cours.')
    if (course.status === 'ARCHIVE') throw new ConflictError('Ce cours est archivé. Choisissez un cours actif.', undefined, 'COURSE_ARCHIVED')
    return course
  }
  private withSession<T>(id: string, work: (session: LiveSession, transaction: Transaction) => Promise<T>): Promise<T> {
    return this.runInTransaction(async transaction => {
      const session = await this.lives.findSessionById(id, transaction)
      if (!session) throw new NotFoundError('Live introuvable.')
      return work(session, transaction)
    })
  }
  private async withTicket<T>(ticket: string, work: (participant: LiveParticipant, session: LiveSession, transaction: Transaction) => Promise<T>): Promise<T> {
    const hash = hashToken(ticket)
    const candidate = await this.lives.findParticipantByTicketHash(hash)
    if (!candidate) throw new UnauthorizedError('Ticket invalide.', 'INVALID_LIVE_TICKET')
    // Toujours verrouiller la session avant le participant : même ordre pour admission, fin et émission de jeton.
    return this.withSession(candidate.liveSessionId, async (session, transaction) => {
      const participant = await this.lives.findParticipantById(candidate.id, transaction)
      if (!participant || participant.ticketHash !== hash) throw new UnauthorizedError('Ticket invalide ou remplacé.', 'INVALID_LIVE_TICKET')
      if (!participant.ticketExpiresAt || participant.ticketExpiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedError('Ticket expiré.', 'EXPIRED_LIVE_TICKET')
      }
      if (participant.userId) {
        const user = await this.users.findById(participant.userId)
        if (!user?.isActive) throw new UnauthorizedError('Compte introuvable ou désactivé.', 'ACCOUNT_DISABLED')
        if (participant.participantType === 'teacher') {
          if (user.role !== 'teacher' || user.id !== session.teacherId || !user.emailVerifiedAt) {
            throw new ForbiddenError('Ce compte ne peut plus animer ce live.')
          }
        } else if (session.accessMode === 'enrolled_only') {
          if (user.role !== 'learner' || !user.emailVerifiedAt || !await this.isEnrolledInLive(user.id, session, transaction)) {
            throw new ForbiddenError('Ce live est réservé aux apprenants inscrits au cours associé.', 'LIVE_ENROLLED_ONLY')
          }
        }
      } else if (session.accessMode === 'enrolled_only') {
        throw new ForbiddenError('Ce live nécessite un compte apprenant inscrit.', 'LIVE_ENROLLED_ONLY')
      }
      return work(participant, session, transaction)
    })
  }

    private assertLiveActive(session: LiveSession): void {
    this.assertNotEnded(session)

    if (session.status !== 'live') {
      throw new ConflictError(
        'Le live n’est pas en cours.',
        undefined,
        'LIVE_NOT_ACTIVE',
      )
    }
  }

  withOwnerTeacherSession<T>(
    sessionId: string,
    actor: LiveActor,
    work: (
      session: LiveSession,
      transaction: Transaction,
    ) => Promise<T>,
    options: { requireLive?: boolean } = {},
  ): Promise<T> {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor)

      if (options.requireLive !== false) {
        this.assertLiveActive(session)
      }

      return work(session, transaction)
    })
  }

  withAdmittedParticipant<T>(
    ticket: string,
    work: (
      participant: LiveParticipant,
      session: LiveSession,
      transaction: Transaction,
    ) => Promise<T>,
  ): Promise<T> {
    return this.withTicket(
      ticket,
      async (participant, session, transaction) => {
        this.assertLiveActive(session)

        if (participant.status !== 'admitted') {
          throw new ForbiddenError(
            participant.status === 'rejected'
              ? 'Votre demande d’accès a été refusée.'
              : 'Vous devez attendre l’accord du professeur.',
            participant.status === 'rejected'
              ? 'LIVE_ACCESS_REJECTED'
              : 'LIVE_WAITING_ADMISSION',
          )
        }

        return work(participant, session, transaction)
      },
    )
  }
  
  async createLive(actor: LiveActor, input: CreateLiveInput) {
    this.assertTeacherVerified(actor)
    const course = await this.assertCourseManageable(input.course_id, actor)
    const id = randomUUID()
    const live = await this.lives.createSession({
      id, teacherId: actor.userId, courseId: course.id, title: input.title, description: input.description ?? null,
      slug: slugifyTitle(input.title), accessMode: input.access_mode, status: 'scheduled',
      livekitRoomName: `live-${id}`, scheduledAt: input.scheduled_at ? new Date(input.scheduled_at) : null,
      scheduledEndAt: input.scheduled_end_at ? new Date(input.scheduled_end_at) : null,
      maxParticipants: input.max_participants ?? LIVE_DEFAULT_CAPACITY,
    })
    return { ...live.toSafeJSON(), course: { id: course.id, title: course.title } }
  }
  async updateLive(sessionId: string, actor: LiveActor, input: CreateLiveInput) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor)
      if (session.status !== 'scheduled') {
        throw new ConflictError('Seules les séances programmées peuvent être modifiées.', undefined, 'LIVE_NOT_EDITABLE')
      }
      const course = await this.assertCourseManageable(input.course_id, actor, transaction)
      session.courseId = course.id
      session.title = input.title
      session.description = input.description ?? null
      session.accessMode = input.access_mode
      session.scheduledAt = input.scheduled_at ? new Date(input.scheduled_at) : null
      session.scheduledEndAt = input.scheduled_end_at ? new Date(input.scheduled_end_at) : null
      session.maxParticipants = input.max_participants ?? LIVE_DEFAULT_CAPACITY
      await this.lives.saveSession(session, transaction)
      return { ...session.toSafeJSON(), course: { id: course.id, title: course.title } }
    })
  }

  async listAccessibleLives(actor: LiveActor, status?: LiveSessionStatus) {
    let sessions: LiveSession[]
    if (actor.role === 'teacher') sessions = await this.lives.listSessionsForTeacher(actor.userId, status)
    else if (actor.role === 'learner') sessions = await this.lives.listSessionsForLearner(actor.userId, status)
    else sessions = await this.lives.listAllSessions(status)
    return sessions.map(session => ({
      ...session.toSafeJSON(), teacher: session.teacher ? { id: session.teacher.id, name: session.teacher.name } : undefined,
    }))
  }
  async getPublicLiveBySlug(slug: string) {
    const session = await this.lives.findSessionBySlug(slug)
    if (!session) throw new NotFoundError('Live introuvable.')
    return {
      id: session.id, title: session.title, description: session.description, slug: session.slug,
      course_id: session.courseId,
      course: session.course ? { id: session.course.id, title: session.course.title } : null,
      max_participants: session.maxParticipants ?? LIVE_DEFAULT_CAPACITY,
      scheduled_end_at: session.scheduledEndAt ?? null,
      access_mode: session.accessMode, status: session.status, scheduled_at: session.scheduledAt,
      started_at: session.startedAt, ended_at: session.endedAt,
      teacher: session.teacher ? { id: session.teacher.id, name: session.teacher.name } : undefined,
    }
  }
  async startLive(sessionId: string, actor: LiveActor) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor)
      this.assertNotEnded(session)
      if (session.courseId) await this.assertCourseManageable(session.courseId, actor, transaction)
      await this.livekit.createRoom(session.livekitRoomName, session.maxParticipants ?? LIVE_DEFAULT_CAPACITY)
      if (session.status === 'scheduled') {
        session.status = 'live'; session.startedAt = new Date()
        await this.lives.saveSession(session, transaction)
      }
      return session.toSafeJSON()
    })
  }
  async endLive(sessionId: string, actor: LiveActor) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor)
      if (session.status !== 'ended') {
        // Ne confirmer la fin qu'après la réussite de l'arrêt de la salle.
        if (session.status === 'live') await this.livekit.deleteRoom(session.livekitRoomName)
        session.status = 'ended'; session.endedAt = new Date()
        await this.lives.saveSession(session, transaction)
      }
      return session.toSafeJSON()
    })
  }
  async joinLive(slug: string, input: PublicJoinInput | undefined, actor?: LiveActor) {
    const found = await this.lives.findSessionBySlug(slug)
    if (!found) throw new NotFoundError('Live introuvable.')
    return this.withSession(found.id, async (session, transaction) => {
      this.assertNotEnded(session)
      const user = actor ? await this.users.findById(actor.userId) : null
      if (actor && !user?.isActive) throw new UnauthorizedError('Compte introuvable ou désactivé.')
      const isOwnerTeacher = Boolean(user?.id === session.teacherId && user?.role === 'teacher')
      if (isOwnerTeacher && !user?.emailVerifiedAt) throw new ForbiddenError('Vérifiez votre adresse email avant de rejoindre votre live.', 'EMAIL_NOT_VERIFIED')
      const isEnrolledLearner = Boolean(user?.role === 'learner' && user.emailVerifiedAt
        && await this.isEnrolledInLive(user.id, session, transaction))
      if (!isOwnerTeacher && !isEnrolledLearner && session.accessMode === 'enrolled_only') {
        throw new ForbiddenError('Ce live est réservé aux apprenants inscrits. Veuillez vous connecter.', 'LIVE_ENROLLED_ONLY')
      }
      if (!user && !input) throw new ForbiddenError('Nom et email requis pour rejoindre ce live.')
      const existing = user ? await this.lives.findParticipantBySessionAndUser(session.id, user.id, transaction) : null
      if (existing?.status === 'rejected') throw new ForbiddenError('Votre accès à ce live a été refusé.', 'LIVE_ACCESS_REJECTED')
      const now = new Date()
      const ticket = randomBytes(32).toString('hex')
      const expires = new Date(now.getTime() + env.LIVE_TICKET_TTL_MINUTES * 60_000)
      // L'admission en mode direct est indépendante du démarrage ; le jeton vidéo attendra le démarrage.
      const directAdmit =
      isOwnerTeacher ||
      (
        session.accessMode !== 'public_waiting_room' &&
        (
          isEnrolledLearner ||
          session.accessMode === 'public_direct'
        )
      )
      let participant: LiveParticipant
      if (existing) {
        existing.ticketHash = hashToken(ticket); existing.ticketExpiresAt = expires
        existing.displayName = user!.name; existing.email = user!.email
        if (directAdmit) { existing.status = 'admitted'; existing.admittedAt ??= now }
        if (isOwnerTeacher) { existing.participantType = 'teacher'; existing.presentationStatus = 'approved' }
        participant = await this.lives.saveParticipant(existing, transaction)
      } else {
        const id = randomUUID()
        participant = await this.lives.createParticipant({
          id, liveSessionId: session.id, userId: user?.id ?? null,
          displayName: user?.name ?? input!.name, email: user?.email ?? input!.email.trim().toLowerCase(),
          participantType: isOwnerTeacher ? 'teacher' : isEnrolledLearner ? 'learner' : 'guest',
          status: directAdmit ? 'admitted' : 'waiting', presentationStatus: isOwnerTeacher ? 'approved' : 'none',
          ticketHash: hashToken(ticket), ticketExpiresAt: expires,
          livekitIdentity: `participant-${id}`, admittedAt: directAdmit ? now : null, rejectedAt: null,
        }, transaction)
      }
      return { ticket, participant: participant.toSafeJSON(), live_status: session.status }
    })
  }
  async getParticipantStatus(ticket: string) {
  return this.withTicket(ticket, async (participant, session) => {
    if (session.status !== 'ended') {
      this.assertNotEnded(session)
    }

    return {
      participant: participant.toSafeJSON(),
      session: {
        id: session.id,
        title: session.title,
        slug: session.slug,
        status: session.status,
        access_mode: session.accessMode,
        scheduled_at: session.scheduledAt,
        scheduled_end_at: session.scheduledEndAt,
      },
    }
  })
}
  async issueLiveKitToken(ticket: string) {
    return this.withTicket(ticket, async (participant, session) => {
      this.assertNotEnded(session)
      if (session.status !== 'live') throw new ConflictError('Le live n’a pas encore démarré.', undefined, 'LIVE_NOT_STARTED')
      if (participant.status !== 'admitted') throw new ForbiddenError(
        participant.status === 'rejected' ? 'Votre demande d’accès a été refusée.' : 'Vous êtes en salle d’attente.',
        participant.status === 'rejected' ? 'LIVE_ACCESS_REJECTED' : 'LIVE_WAITING_ADMISSION',
      )
      const canShareScreen = participant.participantType === 'teacher' || participant.presentationStatus === 'approved'
      const token = await this.livekit.generateParticipantToken({
        roomName: session.livekitRoomName, identity: participant.livekitIdentity,
        displayName: participant.displayName, canShareScreen,
      })
      return {
        token, livekit_url: this.livekit.getPublicUrl(), room_name: session.livekitRoomName,
        identity: participant.livekitIdentity, can_share_screen: canShareScreen, participant: participant.toSafeJSON(),
      }
    })
  }
  async requestPresentation(ticket: string) {
    return this.withTicket(ticket, async (participant, session, transaction) => {
      this.assertNotEnded(session)
      if (session.status !== 'live') throw new ConflictError('Le live n’est pas en cours.', undefined, 'LIVE_NOT_ACTIVE')
      if (participant.status !== 'admitted') throw new ForbiddenError('Vous devez être admis dans le live.', 'LIVE_NOT_ADMITTED')
      if (participant.participantType !== 'teacher' && participant.presentationStatus !== 'approved') {
        participant.presentationStatus = 'pending'
        await this.lives.saveParticipant(participant, transaction)
      }
      return participant.toSafeJSON()
    })
  }
  async listParticipants(sessionId: string, actor: LiveActor) {
    const session = await this.lives.findSessionById(sessionId)
    if (!session) throw new NotFoundError('Live introuvable.')
    this.assertOwnerTeacher(session, actor)
    return (await this.lives.listParticipantsBySession(sessionId)).map(p => p.toSafeJSON())
  }
  async admitParticipant(sessionId: string, participantId: string, actor: LiveActor) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor); this.assertNotEnded(session)
      const participant = await this.lives.findParticipantById(participantId, transaction)
      if (!participant || participant.liveSessionId !== session.id) throw new NotFoundError('Participant introuvable dans ce live.')
      if (participant.status === 'rejected') throw new ConflictError('Cette demande a déjà été refusée.', undefined, 'LIVE_REQUEST_CLOSED')
      if (participant.status === 'waiting') {
        participant.status = 'admitted'; participant.admittedAt = new Date(); participant.rejectedAt = null
        await this.lives.saveParticipant(participant, transaction)
      }
      return participant.toSafeJSON()
    })
  }
  async rejectParticipant(sessionId: string, participantId: string, actor: LiveActor) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor); this.assertNotEnded(session)
      const participant = await this.lives.findParticipantById(participantId, transaction)
      if (!participant || participant.liveSessionId !== session.id) throw new NotFoundError('Participant introuvable dans ce live.')
      if (participant.status !== 'waiting') throw new ConflictError('Seules les demandes en attente peuvent être refusées.', undefined, 'LIVE_REQUEST_CLOSED')
      participant.status = 'rejected'; participant.rejectedAt = new Date(); participant.admittedAt = null
      await this.lives.saveParticipant(participant, transaction)
      return participant.toSafeJSON()
    })
  }
  async decidePresentation(sessionId: string, participantId: string, approved: boolean, actor: LiveActor) {
    return this.withSession(sessionId, async (session, transaction) => {
      this.assertOwnerTeacher(session, actor); this.assertNotEnded(session)
      if (session.status !== 'live') throw new ConflictError('Le live n’est pas en cours.', undefined, 'LIVE_NOT_ACTIVE')
      const participant = await this.lives.findParticipantById(participantId, transaction)
      if (!participant || participant.liveSessionId !== session.id) throw new NotFoundError('Participant introuvable dans ce live.')
      if (participant.status !== 'admitted' || participant.presentationStatus !== 'pending') {
        throw new ConflictError('Aucune demande de présentation en attente.', undefined, 'LIVE_PRESENTATION_NOT_PENDING')
      }
      // Appliquer la permission réelle avant de confirmer la décision en base.
      if (approved) await this.livekit.updateScreenSharePermission(session.livekitRoomName, participant.livekitIdentity, true)
      participant.presentationStatus = approved ? 'approved' : 'rejected'
      await this.lives.saveParticipant(participant, transaction)
      return participant.toSafeJSON()
    })
  }
}
