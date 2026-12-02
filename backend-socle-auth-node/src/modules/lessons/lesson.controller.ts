import type { Request, Response } from 'express'
import { LessonService } from './lesson.service.js'
import { sendSuccess } from '../../shared/api-response.js'
import type { CreateLessonInput } from './lesson.schema.js'

const service = new LessonService()

export const LessonController = {
  async create(req: Request, res: Response) {
    const { moduleId } = req.validated?.params as {
      moduleId: string
    }

    const input = req.validated?.body as CreateLessonInput

    const lesson = await service.create(
      req.auth!.userId,
      moduleId,
      input,
    )

    if (!lesson) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'MODULE_NOT_FOUND',
          message: 'Module introuvable.',
        },
        request_id: res.getHeader('x-request-id')?.toString() ?? null,
      })
    }

    return sendSuccess(res, lesson, 201)
  },

  async index(req: Request, res: Response) {
  const { moduleId } = req.validated?.params as {
    moduleId: string
  }

  const lessons = await service.findPublishedByModule(moduleId, req.auth)

  if (lessons === null) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'MODULE_NOT_FOUND',
        message: 'Module publié introuvable.',
      },
      request_id: res.getHeader('x-request-id')?.toString() ?? null,
    })
  }

  return sendSuccess(res, lessons, 200)
},
}