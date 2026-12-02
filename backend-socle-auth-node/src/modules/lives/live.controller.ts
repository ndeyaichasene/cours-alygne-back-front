import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { LiveService } from './live.service.js'
import type { CreateLiveInput, ListLivesQuery, PublicJoinInput } from './live.schema.js'

export class LiveController {
  constructor(private readonly service: LiveService = new LiveService()) {}

  create = async (req: Request, res: Response) => {
    const live = await this.service.createLive(req.auth!, req.validated!.body as CreateLiveInput)
    return sendSuccess(res, { live }, 201)
  }

  list = async (req: Request, res: Response) => {
    const query = req.validated!.query as ListLivesQuery
    const lives = await this.service.listAccessibleLives(req.auth!, query.status)
    return sendSuccess(res, { lives })
  }

  update = async (req: Request, res: Response) => {
    const live = await this.service.updateLive(
      (req.validated!.params as { sessionId: string }).sessionId,
      req.auth!, req.validated!.body as CreateLiveInput,
    )
    return sendSuccess(res, { live })
  }

  getBySlug = async (req: Request, res: Response) => {
    const live = await this.service.getPublicLiveBySlug((req.validated!.params as { slug: string }).slug)
    return sendSuccess(res, { live })
  }

  join = async (req: Request, res: Response) => {
    const body = req.validated!.body as PublicJoinInput | undefined
    const result = await this.service.joinLive((req.validated!.params as { slug: string }).slug, body, req.auth)
    return sendSuccess(res, result, 201)
  }

  start = async (req: Request, res: Response) => {
    const live = await this.service.startLive((req.validated!.params as { sessionId: string }).sessionId, req.auth!)
    return sendSuccess(res, { live })
  }

  end = async (req: Request, res: Response) => {
    const live = await this.service.endLive((req.validated!.params as { sessionId: string }).sessionId, req.auth!)
    return sendSuccess(res, { live })
  }

  listParticipants = async (req: Request, res: Response) => {
    const participants = await this.service.listParticipants(
      (req.validated!.params as { sessionId: string }).sessionId,
      req.auth!,
    )
    return sendSuccess(res, { participants })
  }

  admitParticipant = async (req: Request, res: Response) => {
    const participant = await this.service.admitParticipant(
      (req.validated!.params as { sessionId: string }).sessionId,
      (req.validated!.params as { participantId: string }).participantId,
      req.auth!,
    )
    return sendSuccess(res, { participant })
  }

  rejectParticipant = async (req: Request, res: Response) => {
    const participant = await this.service.rejectParticipant(
      (req.validated!.params as { sessionId: string }).sessionId,
      (req.validated!.params as { participantId: string }).participantId,
      req.auth!,
    )
    return sendSuccess(res, { participant })
  }

  participantStatus = async (req: Request, res: Response) => {
    const status = await this.service.getParticipantStatus((req.validated!.body as { ticket: string }).ticket)
    return sendSuccess(res, status)
  }

  participantToken = async (req: Request, res: Response) => {
    const result = await this.service.issueLiveKitToken((req.validated!.body as { ticket: string }).ticket)
    return sendSuccess(res, result)
  }

  requestPresentation = async (req: Request, res: Response) => {
    const participant = await this.service.requestPresentation(
      (req.validated!.body as { ticket: string }).ticket,
    )
    return sendSuccess(res, { participant })
  }

  approvePresentation = async (req: Request, res: Response) => {
    const participant = await this.service.decidePresentation(
      (req.validated!.params as { sessionId: string }).sessionId,
      (req.validated!.params as { participantId: string }).participantId,
      true,
      req.auth!,
    )
    return sendSuccess(res, { participant })
  }

  rejectPresentation = async (req: Request, res: Response) => {
    const participant = await this.service.decidePresentation(
      (req.validated!.params as { sessionId: string }).sessionId,
      (req.validated!.params as { participantId: string }).participantId,
      false,
      req.auth!,
    )
    return sendSuccess(res, { participant })
  }
}
