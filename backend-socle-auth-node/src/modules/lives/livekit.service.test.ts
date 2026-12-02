import { describe, expect, it, vi, afterEach } from 'vitest'
import jwt from 'jsonwebtoken'
import { RoomServiceClient } from 'livekit-server-sdk'
import { env } from '../../config/env.js'
import { LiveKitService } from './livekit.service.js'

afterEach(() => vi.restoreAllMocks())
describe('SDK LiveKit officiel', () => {
  it.each([false, true])('signe un jeton avec les permissions réelles écran=%s', async canShareScreen => {
    const token = await new LiveKitService().generateParticipantToken({ roomName: 'room-test', identity: 'participant-test', displayName: 'Aicha', canShareScreen })
    const decoded = jwt.verify(token, env.LIVEKIT_API_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload
    expect(decoded.sub).toBe('participant-test')
    expect(decoded.iss).toBe(env.LIVEKIT_API_KEY)
    expect(decoded.exp! - decoded.nbf!).toBeLessThanOrEqual(env.LIVEKIT_TOKEN_TTL_SECONDS)
    expect(decoded.video).toMatchObject({ room: 'room-test', roomJoin: true, roomAdmin: false, roomCreate: false })
    expect(decoded.video.canPublishSources).toEqual(canShareScreen ? ['camera', 'microphone', 'screen_share', 'screen_share_audio'] : ['camera', 'microphone'])
  })
  it('ne masque pas une erreur réseau lors de la suppression', async () => {
    vi.spyOn(RoomServiceClient.prototype, 'listRooms').mockRejectedValueOnce(new Error('Réseau coupé'))
    await expect(new LiveKitService().deleteRoom('room-test')).rejects.toMatchObject({ status: 503, code: 'LIVEKIT_UNAVAILABLE' })
  })
  it('accepte une salle déjà fermée et supprime une salle existante', async () => {
    const list = vi.spyOn(RoomServiceClient.prototype, 'listRooms').mockResolvedValue([])
    const remove = vi.spyOn(RoomServiceClient.prototype, 'deleteRoom').mockResolvedValue()
    await new LiveKitService().deleteRoom('room-test')
    expect(remove).not.toHaveBeenCalled()
    list.mockResolvedValueOnce([{} as Awaited<ReturnType<RoomServiceClient['listRooms']>>[number]])
    await new LiveKitService().deleteRoom('room-test')
    expect(remove).toHaveBeenCalledWith('room-test')
  })
})


it('utilise la capacité de compatibilité 30 quand aucun choix n’est fourni', async () => {
  const create = vi.spyOn(RoomServiceClient.prototype, 'createRoom').mockResolvedValue({} as Awaited<ReturnType<RoomServiceClient['createRoom']>>)
  await new LiveKitService().createRoom('room-capacity')
  expect(create).toHaveBeenCalledWith({ name: 'room-capacity', emptyTimeout: 600, maxParticipants: 30 })
})


it('transmet une capacité personnalisée au serveur LiveKit', async () => {
  const create = vi.spyOn(RoomServiceClient.prototype, 'createRoom').mockResolvedValue({} as Awaited<ReturnType<RoomServiceClient['createRoom']>>)
  await new LiveKitService().createRoom('petite-classe', 8)
  expect(create).toHaveBeenCalledWith({ name: 'petite-classe', emptyTimeout: 600, maxParticipants: 8 })
})
