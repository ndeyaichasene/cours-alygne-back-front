import { afterEach, describe, expect, it, vi } from 'vitest'
import express, { type RequestHandler } from 'express'
import request from 'supertest'
import { UnauthorizedError } from '../../shared/errors.js'
import { errorHandler } from '../../middlewares/error-handler.js'
import { LiveService } from './live.service.js'

vi.mock('../../middlewares/authenticate.js', async importOriginal => {
  const actual = await importOriginal<typeof import('../../middlewares/authenticate.js')>()
  const authenticate: RequestHandler = (req, _res, next) => {
    const role = req.header('x-test-role')
    if (!role) return next(new UnauthorizedError())
    req.auth = {
      userId: '11111111-1111-4111-8111-111111111111', email: 'prof@test.fr', role: role as 'teacher' | 'admin' | 'learner',
      sessionId: 'auth-session', emailVerifiedAt: req.header('x-test-unverified') ? null : new Date(),
    }
    next()
  }
  return { ...actual, authenticate }
})
import { liveRouter } from './live.routes.js'
const app = express()
app.use(express.json())
app.use('/api/lives', liveRouter)
app.use(errorHandler)
afterEach(() => vi.restoreAllMocks())
const courseId = '55555555-5555-4555-8555-555555555555'
const sessionId = '33333333-3333-4333-8333-333333333333'
const participantId = '44444444-4444-4444-8444-444444444444'
const fakeLive = { id: sessionId } as Awaited<ReturnType<LiveService['createLive']>>

describe('Routes HTTP des lives', () => {
  it('utilise le résultat Zod : titre nettoyé et mode privé par défaut', async () => {
    const create = vi.spyOn(LiveService.prototype, 'createLive').mockResolvedValue(fakeLive)
    const response = await request(app).post('/api/lives').set('x-test-role', 'teacher').send({ course_id: courseId, title: '   Cours React   ' })
    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ role: 'teacher' }), { course_id: courseId, title: 'Cours React', access_mode: 'enrolled_only' })
  })
  it.each(['learner', 'admin'])('refuse la création pour %s avant le service', async role => {
    const create = vi.spyOn(LiveService.prototype, 'createLive')
    expect((await request(app).post('/api/lives').set('x-test-role', role).send({ course_id: courseId, title: 'Cours React' })).status).toBe(403)
    expect(create).not.toHaveBeenCalled()
  })
  it('refuse un professeur non vérifié et les données invalides', async () => {
    const create = vi.spyOn(LiveService.prototype, 'createLive')
    expect((await request(app).post('/api/lives').set('x-test-role', 'teacher').set('x-test-unverified', 'yes').send({ course_id: courseId, title: 'Cours React' })).status).toBe(403)
    expect((await request(app).post('/api/lives').set('x-test-role', 'teacher').send({ course_id: courseId, title: 'x' })).status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })
  it('expose le statut en POST avec ticket dans le body et désactive le cache', async () => {
    const status = vi.spyOn(LiveService.prototype, 'getParticipantStatus').mockResolvedValue({} as Awaited<ReturnType<LiveService['getParticipantStatus']>>)
    const ticket = 'a'.repeat(64)
    const response = await request(app).post('/api/lives/participant/status').send({ ticket })
    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(status).toHaveBeenCalledWith(ticket)
    expect((await request(app).get(`/api/lives/participant/status?ticket=${ticket}`)).status).toBe(404)
    expect((await request(app).post('/api/lives/participant/token').send({ ticket: 'incorrect' })).status).toBe(400)
  })
  it('conserve les routes démarrer et admettre du coach', async () => {
    const start = vi.spyOn(LiveService.prototype, 'startLive').mockResolvedValue(fakeLive)
    const admit = vi.spyOn(LiveService.prototype, 'admitParticipant').mockResolvedValue({} as Awaited<ReturnType<LiveService['admitParticipant']>>)
    expect((await request(app).post(`/api/lives/${sessionId}/start`).set('x-test-role', 'teacher')).status).toBe(200)
    expect(start).toHaveBeenCalledWith(sessionId, expect.objectContaining({ role: 'teacher' }))
    expect((await request(app).post(`/api/lives/${sessionId}/participants/${participantId}/admit`).set('x-test-role', 'teacher')).status).toBe(200)
    expect(admit).toHaveBeenCalledWith(sessionId, participantId, expect.anything())
  })
  it('nettoie le nom et l’e-mail invité, sans connexion obligatoire', async () => {
    const join = vi.spyOn(LiveService.prototype, 'joinLive').mockResolvedValue({} as Awaited<ReturnType<LiveService['joinLive']>>)
    const response = await request(app).post('/api/lives/public/cours-react-abcdef/join').send({ name: '  Aicha  ', email: '  aicha@example.com  ' })
    expect(response.status).toBe(201)
    expect(join).toHaveBeenCalledWith('cours-react-abcdef', { name: 'Aicha', email: 'aicha@example.com' }, undefined)
  })
})


describe('Validation de l’entrée connectée et du cours', () => {
  it('exige un cours UUID pour programmer une séance', async () => {
    const create = vi.spyOn(LiveService.prototype, 'createLive')
    for (const body of [{ title: 'Cours React' }, { title: 'Cours React', course_id: 'incorrect' }]) {
      expect((await request(app).post('/api/lives').set('x-test-role', 'teacher').send(body)).status).toBe(400)
    }
    expect(create).not.toHaveBeenCalled()
  })
  it.each([undefined, {}])('accepte un compte connecté sans renseignements invités : %s', async body => {
    const join = vi.spyOn(LiveService.prototype, 'joinLive').mockResolvedValue({} as Awaited<ReturnType<LiveService['joinLive']>>)
    const call = request(app).post('/api/lives/public/cours-react-abcdef/join').set('x-test-role', 'teacher').set('Authorization', 'Bearer test-token').set('Content-Type', 'application/json')
    const response = body ? await call.send(body) : await call
    expect(response.status).toBe(201)
    expect(join.mock.calls[0]?.[0]).toBe('cours-react-abcdef')
    expect(join.mock.calls[0]?.[2]).toMatchObject({ role: 'teacher' })
  })
  it('refuse un invité incomplet et un Bearer invalide avant le service', async () => {
    const join = vi.spyOn(LiveService.prototype, 'joinLive')
    expect((await request(app).post('/api/lives/public/cours-react-abcdef/join').send({ name: 'Aicha' })).status).toBe(400)
    expect((await request(app).post('/api/lives/public/cours-react-abcdef/join').set('Authorization', 'Bearer invalid').send({ name: 'Aicha', email: 'aicha@example.com' })).status).toBe(401)
    expect(join).not.toHaveBeenCalled()
  })
})


describe('Horaires, capacité et modification HTTP', () => {
  const input = { course_id: courseId, title: 'Atelier React', scheduled_at: '2026-12-10T10:00:00.000Z', scheduled_end_at: '2026-12-10T11:00:00.000Z', max_participants: 12 }
  it('refuse les capacités hors limites et une fin antérieure au début', async () => {
    const create = vi.spyOn(LiveService.prototype, 'createLive')
    for (const body of [{ ...input, max_participants: 4_294_967_296 }, { ...input, max_participants: 0 }, { ...input, max_participants: 2.5 }, { ...input, scheduled_end_at: input.scheduled_at }, { ...input, scheduled_at: null }]) {
      expect((await request(app).post('/api/lives').set('x-test-role', 'teacher').send(body)).status).toBe(400)
    }
    expect(create).not.toHaveBeenCalled()
  })
  it('protège PATCH par la connexion, le rôle, la vérification et la validation', async () => {
    const update = vi.spyOn(LiveService.prototype, 'updateLive').mockResolvedValue(fakeLive)
    const url = `/api/lives/${sessionId}`
    expect((await request(app).patch(url).send(input)).status).toBe(401)
    for (const role of ['admin', 'learner']) expect((await request(app).patch(url).set('x-test-role', role).send(input)).status).toBe(403)
    expect((await request(app).patch(url).set('x-test-role', 'teacher').set('x-test-unverified', 'yes').send(input)).status).toBe(403)
    expect((await request(app).patch(url).set('x-test-role', 'teacher').send({ ...input, max_participants: 0 })).status).toBe(400)
    expect(update).not.toHaveBeenCalled()
    expect((await request(app).patch(url).set('x-test-role', 'teacher').send(input)).status).toBe(200)
    expect(update).toHaveBeenCalledWith(sessionId, expect.objectContaining({ role: 'teacher' }), { ...input, access_mode: 'enrolled_only' })
  })
})


it('accepte une capacité supérieure à 30, choisie par le professeur', async () => {
  const create = vi.spyOn(LiveService.prototype, 'createLive').mockResolvedValue(fakeLive)
  const body = { course_id: courseId, title: 'Grande classe React', max_participants: 80 }
  expect((await request(app).post('/api/lives').set('x-test-role', 'teacher').send(body)).status).toBe(201)
  expect(create).toHaveBeenCalledWith(expect.anything(), { ...body, access_mode: 'enrolled_only' })
  const update = vi.spyOn(LiveService.prototype, 'updateLive').mockResolvedValue(fakeLive)
  expect((await request(app).patch(`/api/lives/${sessionId}`).set('x-test-role', 'teacher').send(body)).status).toBe(200)
  expect(update).toHaveBeenCalledWith(sessionId, expect.anything(), { ...body, access_mode: 'enrolled_only' })
})
