import type { Request, Response } from 'express'
import { ModuleService } from './module.service.js'
import { sendSuccess } from '../../shared/api-response.js'
import type { CreateModuleInput } from './module.schema.js'

const service = new ModuleService()

export const ModuleController = {
  async create(req: Request, res: Response) {
    const { id } = req.validated?.params as { id: string }
    const input = req.validated?.body as CreateModuleInput

    const module = await service.create(
      req.auth!.userId,
      id,
      {
        title: input.title,
        description: input.description ?? null,
        position: input.position,
      },
      req.auth!.role,
    )

    if (!module) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'COURSE_NOT_FOUND',
          message: 'Cours introuvable.',
        },
        request_id: res.getHeader('x-request-id')?.toString() ?? null,
      })
    }

    return sendSuccess(res, module, 201)
  },

    async index(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }

        const query = req.validated?.query as {page: number,per_page: number}

        const result = await service.findPublishedByCourse(id,query.page,query.per_page,req.auth)

        if (!result) {
            return res.status(404).json({
                success: false,
                error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours publié introuvable.',
                },
                request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return sendSuccess(res, result.modules, 200, result.pagination)
    },
}
