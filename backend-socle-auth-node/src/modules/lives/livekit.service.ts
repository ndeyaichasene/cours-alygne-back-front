import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk'
import { env } from '../../config/env.js'
import { AppError } from '../../shared/errors.js'
import { LIVE_DEFAULT_CAPACITY } from './live.constants.js'

export interface LiveKitTokenInput {
  roomName: string
  identity: string
  displayName: string
  canShareScreen: boolean
}
export interface ILiveKitService {
  createRoom(roomName: string, maxParticipants?: number): Promise<void>
  deleteRoom(roomName: string): Promise<void>
  generateParticipantToken(input: LiveKitTokenInput): Promise<string>
  updateScreenSharePermission(roomName: string, identity: string, canShareScreen: boolean): Promise<void>
  getPublicUrl(): string
}

export class LiveKitService implements ILiveKitService {
  private client(): RoomServiceClient {
    return new RoomServiceClient(env.LIVEKIT_URL.replace(/^ws/, 'http'), env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET)
  }
  private async remote<T>(work: () => Promise<T>): Promise<T> {
    try { return await work() } catch {
      throw new AppError(503, 'LIVEKIT_UNAVAILABLE', 'LiveKit est inaccessible ou a refusé cette opération. Vérifiez le serveur et les clés du backend, puis réessayez.')
    }
  }
  private allowedSources(canShareScreen: boolean): TrackSource[] {
    const sources = [TrackSource.CAMERA, TrackSource.MICROPHONE]
    if (canShareScreen) sources.push(TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO)
    return sources
  }
  getPublicUrl(): string { return env.LIVEKIT_URL }

  async createRoom(roomName: string, maxParticipants = LIVE_DEFAULT_CAPACITY): Promise<void> {
    await this.remote(() => this.client().createRoom({ name: roomName, emptyTimeout: 600, maxParticipants }))
  }
  async deleteRoom(roomName: string): Promise<void> {
    await this.remote(async () => {
      const client = this.client()
      // Une salle déjà vide/fermée est normale ; une panne serveur ne doit pas être ignorée.
      const rooms = await client.listRooms([roomName])
      if (rooms.length) await client.deleteRoom(roomName)
    })
  }
  async generateParticipantToken(input: LiveKitTokenInput): Promise<string> {
    const token = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
      identity: input.identity, name: input.displayName, ttl: env.LIVEKIT_TOKEN_TTL_SECONDS,
    })
    token.addGrant({
      room: input.roomName,
      roomJoin: true,
      roomAdmin: false,
      roomCreate: false,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
      canUpdateOwnMetadata: true,
      canPublishSources: this.allowedSources(input.canShareScreen),
    })
    return token.toJwt()
  }
  async updateScreenSharePermission(roomName: string, identity: string, canShareScreen: boolean): Promise<void> {
    await this.remote(() => this.client().updateParticipant(roomName, identity, {
      permission: {
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
        canUpdateMetadata: true,
        canPublishSources: this.allowedSources(canShareScreen),
      },
    }))
  }
}
