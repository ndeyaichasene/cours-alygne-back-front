import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { LiveQuizService } from './live-quiz.service.js'
import type {
  CreateLiveQuizInput,
  LiveQuizParams,
  ParticipantQuizParams,
  SubmitLiveQuizAnswerInput,
} from './live-quiz.schema.js'

export class LiveQuizController {
  constructor(
    private readonly service: LiveQuizService = new LiveQuizService(),
  ) {}

  launch = async (req: Request, res: Response) => {
    const { sessionId } = req.validated!.params as {
      sessionId: string
    }

    const body = req.validated!.body as CreateLiveQuizInput

    const result = await this.service.launchQuiz(
      sessionId,
      req.auth!,
      body,
    )

    return sendSuccess(res, result, 201)
  }

  list = async (req: Request, res: Response) => {
    const { sessionId } = req.validated!.params as {
      sessionId: string
    }

    const result = await this.service.listTeacherQuizzes(
      sessionId,
      req.auth!,
    )

    return sendSuccess(res, result)
  }

  close = async (req: Request, res: Response) => {
    const { sessionId, quizId } =
      req.validated!.params as LiveQuizParams

    const result = await this.service.closeQuiz(
      sessionId,
      quizId,
      req.auth!,
    )

    return sendSuccess(res, result)
  }

  results = async (req: Request, res: Response) => {
    const { sessionId, quizId } =
      req.validated!.params as LiveQuizParams

    const result = await this.service.getTeacherResults(
      sessionId,
      quizId,
      req.auth!,
    )

    return sendSuccess(res, result)
  }

  current = async (req: Request, res: Response) => {
    const { ticket } = req.validated!.body as {
      ticket: string
    }

    const result = await this.service.getCurrentQuiz(ticket)

    return sendSuccess(res, result)
  }

  answer = async (req: Request, res: Response) => {
    const { quizId } =
      req.validated!.params as ParticipantQuizParams

    const body = req.validated!.body as SubmitLiveQuizAnswerInput

    const result = await this.service.submitAnswer(quizId, body)

    return sendSuccess(res, result, 201)
  }
}