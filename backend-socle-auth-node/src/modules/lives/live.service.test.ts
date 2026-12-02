import { describe, expect, it, vi } from 'vitest'
import type { Transaction } from 'sequelize'
import { LiveService, type LiveActor } from './live.service.js'
import type {
  CreateLiveParticipantRecord,
  CreateLiveSessionRecord,
  ILiveRepository,
} from './live.repository.js'
import type { ILiveKitService, LiveKitTokenInput } from './livekit.service.js'
import type { LiveParticipant } from './live-participant.model.js'
import type { LiveSession, LiveSessionStatus } from './live-session.model.js'
import type { IUserRepository } from '../users/user.repository.js'
import type { User } from '../users/user.model.js'
import type { Course } from '../courses/course.model.js'

const COURSE_ID = '55555555-5555-4555-8555-555555555555'

function makeSession(record: CreateLiveSessionRecord): LiveSession {
  const obj = {
    ...record,
    startedAt: null as Date | null,
    endedAt: null as Date | null,
    createdAt: new Date(),
    updatedAt: new Date(),
    toSafeJSON() {
      return {
        id: this.id,
        teacher_id: this.teacherId,
        course_id: this.courseId,
        course: null,
        max_participants: this.maxParticipants ?? 30,
        scheduled_end_at: this.scheduledEndAt ?? null,
        title: this.title,
        description: this.description,
        slug: this.slug,
        access_mode: this.accessMode,
        status: this.status,
        livekit_room_name: this.livekitRoomName,
        scheduled_at: this.scheduledAt,
        started_at: this.startedAt,
        ended_at: this.endedAt,
        created_at: this.createdAt,
        updated_at: this.updatedAt,
      }
    },
  }
  return obj as unknown as LiveSession
}

function makeParticipant(record: CreateLiveParticipantRecord): LiveParticipant {
  const obj = {
    ...record,
    createdAt: new Date(),
    updatedAt: new Date(),
    toSafeJSON() {
      return {
        id: this.id,
        live_session_id: this.liveSessionId,
        user_id: this.userId,
        display_name: this.displayName,
        email: this.email,
        participant_type: this.participantType,
        status: this.status,
        presentation_status: this.presentationStatus,
        livekit_identity: this.livekitIdentity,
        admitted_at: this.admittedAt,
        rejected_at: this.rejectedAt,
        created_at: this.createdAt,
        updated_at: this.updatedAt,
      }
    },
  }
  return obj as unknown as LiveParticipant
}

class FakeLiveRepository implements ILiveRepository {
  courses = new Map<string, Course>()
  sessions = new Map<string, LiveSession>()
  participants = new Map<string, LiveParticipant>()
  enrollments = new Set<string>() // `${userId}:${teacherId}`

  async findCourseById(id: string) { return this.courses.get(id) ?? null }
  async isLearnerEnrolledInCourse(userId: string, courseId: string) {
    return this.enrollments.has(`${userId}:${courseId}`) && this.courses.get(courseId)?.status !== 'ARCHIVE'
  }
  async createSession(data: CreateLiveSessionRecord): Promise<LiveSession> {
    const s = makeSession(data)
    this.sessions.set(s.id, s)
    return s
  }
  async findSessionById(id: string): Promise<LiveSession | null> {
    return this.sessions.get(id) ?? null
  }
  async findSessionBySlug(slug: string): Promise<LiveSession | null> {
    return [...this.sessions.values()].find((s) => s.slug === slug) ?? null
  }
  async listSessionsForTeacher(teacherId: string, status?: LiveSessionStatus) {
    return [...this.sessions.values()].filter(
      (s) => s.teacherId === teacherId && (!status || s.status === status),
    )
  }
  async listSessionsForLearner(_userId: string, status?: LiveSessionStatus) {
    return [...this.sessions.values()].filter((s) => !status || s.status === status)
  }
  async listAllSessions(status?: LiveSessionStatus) {
    return [...this.sessions.values()].filter((s) => !status || s.status === status)
  }
  async isLearnerEnrolledWithTeacher(userId: string, teacherId: string): Promise<boolean> {
    return this.enrollments.has(`${userId}:${teacherId}`)
  }
  async findParticipantById(id: string): Promise<LiveParticipant | null> {
    return this.participants.get(id) ?? null
  }
  async findParticipantBySessionAndUser(liveSessionId: string, userId: string) {
    return (
      [...this.participants.values()].find(
        (p) => p.liveSessionId === liveSessionId && p.userId === userId,
      ) ?? null
    )
  }
  async findParticipantByTicketHash(ticketHash: string) {
    return (
      [...this.participants.values()].find((p) => p.ticketHash === ticketHash) ?? null
    )
  }
  async createParticipant(data: CreateLiveParticipantRecord): Promise<LiveParticipant> {
    const p = makeParticipant(data)
    this.participants.set(p.id, p)
    return p
  }
  async listParticipantsBySession(liveSessionId: string) {
    return [...this.participants.values()].filter((p) => p.liveSessionId === liveSessionId)
  }
  async saveSession(session: LiveSession) {
    this.sessions.set(session.id, session)
    return session
  }
  async saveParticipant(participant: LiveParticipant) {
    this.participants.set(participant.id, participant)
    return participant
  }
}

class FakeLiveKitService implements ILiveKitService {
  createdRooms: string[] = []
  capacities: number[] = []
  deletedRooms: string[] = []
  permissionUpdates: Array<{ roomName: string; identity: string; canShareScreen: boolean }> = []

  getPublicUrl(): string {
    return 'ws://localhost:7880'
  }
  async createRoom(roomName: string, capacity = 30) {
    this.capacities.push(capacity)
    this.createdRooms.push(roomName)
  }
  async deleteRoom(roomName: string) {
    this.deletedRooms.push(roomName)
  }
  async generateParticipantToken(input: LiveKitTokenInput) {
    return `lk-token:${input.roomName}:${input.identity}:share=${input.canShareScreen}`
  }
  async updateScreenSharePermission(roomName: string, identity: string, canShareScreen: boolean) {
    this.permissionUpdates.push({ roomName, identity, canShareScreen })
  }
}

class FakeUserRepo {
  users = new Map<string, User>()
  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null
  }
}

function setup() {
  const repo = new FakeLiveRepository()
  const users = new FakeUserRepo()
  const livekit = new FakeLiveKitService()

  const teacher1: LiveActor = {
    userId: '11111111-1111-4111-8111-111111111111',
    email: 'prof1@test.fr',
    role: 'teacher',
    emailVerifiedAt: new Date(),
  }
  const teacher2: LiveActor = {
    userId: '22222222-2222-4222-8222-222222222222',
    email: 'prof2@test.fr',
    role: 'teacher',
    emailVerifiedAt: new Date(),
  }
  const learner: LiveActor = {
    userId: '33333333-3333-4333-8333-333333333333',
    email: 'eleve@test.fr',
    role: 'learner',
    emailVerifiedAt: new Date(),
  }
  const admin: LiveActor = {
    userId: '44444444-4444-4444-8444-444444444444',
    email: 'admin@test.fr',
    role: 'admin',
    emailVerifiedAt: new Date(),
  }

  for (const a of [teacher1, teacher2, learner, admin]) {
    users.users.set(a.userId, {
      id: a.userId,
      name: a.email.split('@')[0],
      email: a.email,
      role: a.role,
      isActive: true,
      emailVerifiedAt: a.emailVerifiedAt,
    } as unknown as User)
  }

  repo.courses.set(COURSE_ID, { id: COURSE_ID, title: 'Apprendre React', teacherId: teacher1.userId, status: 'PUBLIE' } as Course)

  const service = new LiveService(
    repo,
    users as unknown as IUserRepository,
    livekit,
    async (fn) => fn({} as Transaction),
  )

  return { service, repo, users, livekit, teacher1, teacher2, learner, admin }
}

describe('LiveService', () => {
  it('refuse la création et le démarrage pour un apprenant ou un administrateur', async () => {
    const { service, teacher1, learner, admin } = setup()

    await expect(
      service.createLive(learner, { course_id: COURSE_ID, title: 'Live élève', access_mode: 'enrolled_only' }),
    ).rejects.toThrow(/professeur/i)

    await expect(
      service.createLive(admin, { course_id: COURSE_ID, title: 'Live admin', access_mode: 'enrolled_only' }),
    ).rejects.toThrow(/professeur/i)

    const live = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Cours Node.js',
      access_mode: 'enrolled_only',
    })

    await expect(service.startLive(live.id, admin)).rejects.toThrow(/professeur/i)
    await expect(service.endLive(live.id, admin)).rejects.toThrow(/professeur/i)
  })

  it('refuse la gestion du live d’un autre professeur', async () => {
    const { service, teacher1, teacher2 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Cours privé',
      access_mode: 'public_waiting_room',
    })

    await expect(service.startLive(live.id, teacher2)).rejects.toThrow(/propriétaire/i)
    await expect(service.listParticipants(live.id, teacher2)).rejects.toThrow(/propriétaire/i)
  })

  it('donne un accès direct aux apprenants inscrits et empêche le contournement par email invité', async () => {
    const { service, repo, teacher1, learner } = setup()
    repo.enrollments.add(`${learner.userId}:${COURSE_ID}`)

    const live = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Live Salle d’attente',
      access_mode: 'public_waiting_room',
    })
    await service.startLive(live.id, teacher1)

    // Apprenant authentifié et inscrit -> admis directement
    const learnerJoin = await service.joinLive(live.slug, undefined, learner)
    expect(learnerJoin.participant.status).toBe('admitted')
    expect(learnerJoin.participant.participant_type).toBe('learner')

    // Invité saisissant l'email de l'apprenant -> reste guest en salle d'attente
    const guestJoin = await service.joinLive(live.slug, {
      name: 'Imposteur',
      email: learner.email,
    })
    expect(guestJoin.participant.participant_type).toBe('guest')
    expect(guestJoin.participant.status).toBe('waiting')

    // Un participant en attente ne reçoit jamais de jeton LiveKit
    await expect(service.issueLiveKitToken(guestJoin.ticket)).rejects.toThrow(/salle d’attente/i)
  })

  it('gère l’admission, le refus, les tickets invalides/expirés et l’isolation entre lives', async () => {
    const { service, repo, teacher1 } = setup()
    const liveA = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Live A',
      access_mode: 'public_waiting_room',
    })
    const liveB = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Live B',
      access_mode: 'public_waiting_room',
    })
    await service.startLive(liveA.id, teacher1)
    await service.startLive(liveB.id, teacher1)

    const guestA = await service.joinLive(liveA.slug, { name: 'Alice', email: 'alice@test.fr' })
    const guestB = await service.joinLive(liveB.slug, { name: 'Bob', email: 'bob@test.fr' })

    // Participant d'un autre live -> NotFoundError
    await expect(
      service.admitParticipant(liveA.id, guestB.participant.id, teacher1),
    ).rejects.toThrow(/introuvable/i)

    // Admission puis obtention du jeton
    await service.admitParticipant(liveA.id, guestA.participant.id, teacher1)
    const tokenRes = await service.issueLiveKitToken(guestA.ticket)
    expect(tokenRes.token).toContain('share=false')

    // Refus -> plus de jeton
    await service.rejectParticipant(liveB.id, guestB.participant.id, teacher1)
    await expect(service.issueLiveKitToken(guestB.ticket)).rejects.toThrow(/refusée/i)

    // Ticket invalide
    await expect(service.issueLiveKitToken('ticket-invalide-123456')).rejects.toThrow(/invalide/i)

    // Ticket expiré
    const pA = await repo.findParticipantById(guestA.participant.id)
    pA!.ticketExpiresAt = new Date(Date.now() - 10_000)
    await expect(service.issueLiveKitToken(guestA.ticket)).rejects.toThrow(/expiré/i)
  })

  it('gère les demandes de partage d’écran et la fin du live', async () => {
    const { service, livekit, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID,
      title: 'Live Partage',
      access_mode: 'public_direct',
    })

    // Pas de jeton avant démarrage
    const guest = await service.joinLive(live.slug, { name: 'Claire', email: 'claire@test.fr' })
    await expect(service.issueLiveKitToken(guest.ticket)).rejects.toThrow(/pas encore démarré/i)

    await service.startLive(live.id, teacher1)
    await service.admitParticipant(live.id, guest.participant.id, teacher1)

    const requested = await service.requestPresentation(guest.ticket)
    expect(requested.presentation_status).toBe('pending')

    const approved = await service.decidePresentation(
      live.id,
      guest.participant.id,
      true,
      teacher1,
    )
    expect(approved.presentation_status).toBe('approved')
    expect(livekit.permissionUpdates).toHaveLength(1)
    expect(livekit.permissionUpdates[0]?.canShareScreen).toBe(true)

    const tokenAfterApprove = await service.issueLiveKitToken(guest.ticket)
    expect(tokenAfterApprove.can_share_screen).toBe(true)
    expect(tokenAfterApprove.token).toContain('share=true')

    // Fin du live -> supprime la salle et refuse de nouveaux accès
    await service.endLive(live.id, teacher1)
    expect(livekit.deletedRooms).toContain(live.livekit_room_name)
    await expect(service.issueLiveKitToken(guest.ticket)).rejects.toThrow(/terminé/i)
    await expect(
      service.joinLive(live.slug, { name: 'Dan', email: 'dan@test.fr' }),
    ).rejects.toThrow(/terminé/i)
  })
})


describe('Régressions des lives', () => {
  it('admet un invité public direct avant le démarrage et émet le jeton dès le démarrage sans admission manuelle', async () => {
    const { service, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Accès direct', access_mode: 'public_direct' })
    const join = await service.joinLive(live.slug, { name: 'Invité', email: 'guest@test.fr' })
    expect(join.participant.status).toBe('admitted')
    await expect(service.issueLiveKitToken(join.ticket)).rejects.toMatchObject({ code: 'LIVE_NOT_STARTED' })
    await service.startLive(live.id, teacher1)
    await expect(service.issueLiveKitToken(join.ticket)).resolves.toHaveProperty('token')
  })

  it.each(['enrolled_only', 'public_direct', 'public_waiting_room'] as const)('admet un apprenant inscrit en mode %s', async access_mode => {
    const { service, repo, teacher1, learner } = setup()
    repo.enrollments.add(`${learner.userId}:${COURSE_ID}`)
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Cours du professeur', access_mode })
    expect((await service.joinLive(live.slug, undefined, learner)).participant.status).toBe('admitted')
  })

  it('refuse un invité et un apprenant non inscrit dans un live privé', async () => {
    const { service, teacher1, learner } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Cours privé', access_mode: 'enrolled_only' })
    await expect(service.joinLive(live.slug, { name: 'Invité', email: learner.email })).rejects.toMatchObject({ status: 403 })
    await expect(service.joinLive(live.slug, undefined, learner)).rejects.toMatchObject({ status: 403 })
  })

  it('ne privilégie pas un apprenant non vérifié même inscrit', async () => {
    const { service, repo, users, teacher1, learner } = setup()
    repo.enrollments.add(`${learner.userId}:${COURSE_ID}`)
    users.users.get(learner.userId)!.emailVerifiedAt = null
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'En attente', access_mode: 'public_waiting_room' })
    expect((await service.joinLive(live.slug, undefined, learner)).participant.status).toBe('waiting')
  })

  it('ne délivre plus de jeton au compte désactivé ou dont l’inscription privée a été retirée', async () => {
    const { service, repo, users, teacher1, learner } = setup()
    repo.enrollments.add(`${learner.userId}:${COURSE_ID}`)
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Accès privé', access_mode: 'enrolled_only' })
    await service.startLive(live.id, teacher1)
    const join = await service.joinLive(live.slug, undefined, learner)
    repo.enrollments.clear()
    await expect(service.issueLiveKitToken(join.ticket)).rejects.toMatchObject({ status: 403 })
    users.users.get(learner.userId)!.isActive = false
    await expect(service.issueLiveKitToken(join.ticket)).rejects.toMatchObject({ code: 'ACCOUNT_DISABLED' })
  })

  it('retire les droits d’animation si le professeur devient administrateur', async () => {
    const { service, users, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Animation', access_mode: 'public_direct' })
    await service.startLive(live.id, teacher1)
    const join = await service.joinLive(live.slug, undefined, teacher1)
    users.users.get(teacher1.userId)!.role = 'admin'
    await expect(service.issueLiveKitToken(join.ticket)).rejects.toMatchObject({ status: 403 })
  })

  it('remplace le ticket du même compte et invalide l’ancien sans créer un doublon', async () => {
    const { service, repo, teacher1, learner } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Reconnexion', access_mode: 'public_direct' })
    const first = await service.joinLive(live.slug, undefined, learner)
    const second = await service.joinLive(live.slug, undefined, learner)
    expect(first.participant.id).toBe(second.participant.id)
    expect(repo.participants.size).toBe(1)
    await expect(service.getParticipantStatus(first.ticket)).rejects.toMatchObject({ code: 'INVALID_LIVE_TICKET' })
    await expect(service.getParticipantStatus(second.ticket)).resolves.toHaveProperty('participant')
  })

  it('empêche de réaccepter un refus et de refuser une personne déjà admise avec la route salle d’attente', async () => {
    const { service, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Décisions', access_mode: 'public_waiting_room' })
    const first = await service.joinLive(live.slug, { name: 'Alice', email: 'alice@test.fr' })
    await service.rejectParticipant(live.id, first.participant.id, teacher1)
    await expect(service.admitParticipant(live.id, first.participant.id, teacher1)).rejects.toMatchObject({ status: 409 })
    const second = await service.joinLive(live.slug, { name: 'Bob', email: 'bob@test.fr' })
    await service.admitParticipant(live.id, second.participant.id, teacher1)
    await expect(service.rejectParticipant(live.id, second.participant.id, teacher1)).rejects.toMatchObject({ status: 409 })
  })

  it('ne confirme pas une fin si LiveKit refuse la suppression ; permet de réessayer', async () => {
    const { service, repo, livekit, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Arrêt', access_mode: 'public_direct' })
    await service.startLive(live.id, teacher1)
    vi.spyOn(livekit, 'deleteRoom').mockRejectedValueOnce(new Error('Panne réseau'))
    await expect(service.endLive(live.id, teacher1)).rejects.toThrow('Panne réseau')
    expect(repo.sessions.get(live.id)!.status).toBe('live')
    await service.endLive(live.id, teacher1)
    expect(repo.sessions.get(live.id)!.status).toBe('ended')
  })

  it('annule un rendez-vous avant démarrage sans contacter LiveKit', async () => {
    const { service, livekit, teacher1 } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Annulation', access_mode: 'public_direct' })
    await service.endLive(live.id, teacher1)
    expect(livekit.deletedRooms).toHaveLength(0)
  })

  it('conserve une demande écran en attente si la mise à jour LiveKit échoue et vérifie le professeur', async () => {
    const { service, livekit, teacher1, teacher2, admin } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Présentation', access_mode: 'public_direct' })
    await service.startLive(live.id, teacher1)
    const join = await service.joinLive(live.slug, { name: 'Alice', email: 'alice@test.fr' })
    await expect(service.decidePresentation(live.id, join.participant.id, true, teacher1)).rejects.toMatchObject({ status: 409 })
    await service.requestPresentation(join.ticket)
    for (const actor of [teacher2, admin]) {
      await expect(service.decidePresentation(live.id, join.participant.id, true, actor)).rejects.toMatchObject({ status: 403 })
    }
    vi.spyOn(livekit, 'updateScreenSharePermission').mockRejectedValueOnce(new Error('Participant déconnecté'))
    await expect(service.decidePresentation(live.id, join.participant.id, true, teacher1)).rejects.toThrow()
    expect((await service.getParticipantStatus(join.ticket)).participant.presentation_status).toBe('pending')
    await service.decidePresentation(live.id, join.participant.id, false, teacher1)
    expect((await service.getParticipantStatus(join.ticket)).participant.presentation_status).toBe('rejected')
    // Refuser une demande ne nécessite pas d’accorder puis de retirer des permissions.
    expect(livekit.permissionUpdates).toHaveLength(0)
  })
})


describe('Lives rattachés à un cours', () => {
  it('rattache la création au cours et expose son titre', async () => {
    const { service, teacher1, repo } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Révision React', access_mode: 'enrolled_only' })
    expect(live.course_id).toBe(COURSE_ID)
    expect(live.course).toEqual({ id: COURSE_ID, title: 'Apprendre React' })
    expect(repo.sessions.get(live.id)?.courseId).toBe(COURSE_ID)
  })

  it('refuse un cours inexistant, archivé ou appartenant à un autre professeur', async () => {
    const { service, teacher1, teacher2, repo } = setup()
    const input = { course_id: COURSE_ID, title: 'Mon direct', access_mode: 'enrolled_only' as const }
    await expect(service.createLive(teacher2, input)).rejects.toMatchObject({ status: 403 })
    await expect(service.createLive(teacher1, { ...input, course_id: '66666666-6666-4666-8666-666666666666' })).rejects.toMatchObject({ status: 404 })
    repo.courses.get(COURSE_ID)!.status = 'ARCHIVE'
    await expect(service.createLive(teacher1, input)).rejects.toMatchObject({ status: 409, code: 'COURSE_ARCHIVED' })
    expect(repo.sessions.size).toBe(0)
  })

  it('ne donne pas le droit direct aux inscrits à un autre cours du même professeur', async () => {
    const { service, teacher1, learner, repo } = setup()
    const otherCourse = '66666666-6666-4666-8666-666666666666'
    repo.enrollments.add(`${learner.userId}:${otherCourse}`)
    const waiting = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Classe React', access_mode: 'public_waiting_room' })
    expect((await service.joinLive(waiting.slug, undefined, learner)).participant.status).toBe('waiting')
    const privateLive = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Classe privée', access_mode: 'enrolled_only' })
    await expect(service.joinLive(privateLive.slug, undefined, learner)).rejects.toMatchObject({ status: 403 })
    repo.enrollments.add(`${learner.userId}:${COURSE_ID}`)
    expect((await service.joinLive(privateLive.slug, undefined, learner)).participant.status).toBe('admitted')
  })

  it('empêche le démarrage si le cours a été archivé entre-temps', async () => {
    const { service, teacher1, repo, livekit } = setup()
    const live = await service.createLive(teacher1, { course_id: COURSE_ID, title: 'Classe à venir', access_mode: 'public_direct' })
    repo.courses.get(COURSE_ID)!.status = 'ARCHIVE'
    await expect(service.startLive(live.id, teacher1)).rejects.toMatchObject({ code: 'COURSE_ARCHIVED' })
    expect(livekit.createdRooms).toHaveLength(0)
    expect(repo.sessions.get(live.id)?.status).toBe('scheduled')
  })

  it('conserve les droits des anciennes séances sans cours associé', async () => {
    const { service, teacher1, repo, learner } = setup()
    const legacy = await repo.createSession({ id: '77777777-7777-4777-8777-777777777777', teacherId: teacher1.userId, courseId: null, title: 'Ancien live', description: null, slug: 'ancien-live', accessMode: 'enrolled_only', status: 'scheduled', livekitRoomName: 'legacy-room', scheduledAt: null })
    repo.enrollments.add(`${learner.userId}:${teacher1.userId}`)
    expect((await service.joinLive(legacy.slug, undefined, learner)).participant.status).toBe('admitted')
    expect(repo.sessions.get(legacy.id)?.courseId).toBeNull()
  })
})


describe('Programmation complète des directs', () => {
  it('conserve la fin prévue et applique la capacité choisie à la salle vidéo', async () => {
    const { service, repo, teacher1, livekit } = setup()
    const input = { course_id: COURSE_ID, title: 'Atelier en petit groupe', access_mode: 'public_direct' as const,
      scheduled_at: '2026-12-10T10:00:00.000Z', scheduled_end_at: '2026-12-10T11:30:00.000Z', max_participants: 80 }
    const live = await service.createLive(teacher1, input)
    expect(live.max_participants).toBe(80)
    expect(repo.sessions.get(live.id)?.scheduledEndAt?.toISOString()).toBe(input.scheduled_end_at)
    expect((await service.getPublicLiveBySlug(live.slug)).scheduled_end_at?.toISOString()).toBe(input.scheduled_end_at)
    await service.startLive(live.id, teacher1)
    expect(livekit.capacities).toEqual([80])
  })
  it('permet au propriétaire de modifier une séance programmée sans changer le lien', async () => {
    const { service, teacher1, teacher2, admin } = setup()
    const input = { course_id: COURSE_ID, title: 'Atelier initial', access_mode: 'enrolled_only' as const }
    const original = await service.createLive(teacher1, input)
    await expect(service.updateLive(original.id, teacher2, input)).rejects.toThrow(/propriétaire/i)
    await expect(service.updateLive(original.id, admin, input)).rejects.toThrow(/professeur/i)
    const updated = await service.updateLive(original.id, teacher1, { ...input, title: 'Atelier modifié', max_participants: 9 })
    expect(updated.title).toBe('Atelier modifié')
    expect(updated.slug).toBe(original.slug)
    expect(updated.max_participants).toBe(9)
    await service.startLive(original.id, teacher1)
    await expect(service.updateLive(original.id, teacher1, input)).rejects.toMatchObject({ code: 'LIVE_NOT_EDITABLE' })
    await service.endLive(original.id, teacher1)
    await expect(service.updateLive(original.id, teacher1, input)).rejects.toMatchObject({ code: 'LIVE_NOT_EDITABLE' })
  })
})
