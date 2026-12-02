import type { Request, Response } from 'express'
import { CourseService } from './course.service.js'
import { UserRepository } from '../users/user.repository.js'
import { sendSuccess } from '../../shared/api-response.js'
import type { CreateCourseInput, UpdateCourseInput } from './course.schema.js'

const service = new CourseService()
const userRepo = new UserRepository()

export const CourseController = {
    async create(req: Request, res: Response) {
        const input = req.validated?.body as CreateCourseInput

        const result = await service.create(req.auth!.userId, {
            title: input.title,
            description: input.description ?? null,
            category: input.category,
        });

        res.setHeader('Location', `/api/courses/${result.id}`);

        return sendSuccess(res, result, 201);
    },

    async index(req:Request,res:Response){
        const courses = await service.findAll(req.auth!.userId, req.auth!.role);

        return sendSuccess(res,courses,200);
    },

    async show(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }

        const course = await service.findById(req.auth!.userId, id, req.auth!.role)

        if (!course) {
            return res.status(404).json({
            success: false,
            error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours introuvable',
            },
            request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return sendSuccess(res, course, 200)
    },

    async update(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }
        const input = req.validated?.body as UpdateCourseInput

        const course = await service.update(
            req.auth!.userId,
            id,
            input,
            req.auth!.role,
        )

        if (!course) {
            return res.status(404).json({
            success: false,
            error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours introuvable.',
            },
            request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return sendSuccess(res, course, 200)
    },

    async delete(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }

        const deleted = await service.delete(req.auth!.userId, id, req.auth!.role)

        if (!deleted) {
            return res.status(404).json({
            success: false,
            error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours introuvable.',
            },
            request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return res.status(204).send()
    },

    async publish(req: Request, res: Response) {

        const { id } = req.validated?.params as { id: string };
        const course = await service.publish(req.auth!.userId, id, req.auth!.role);

        if (!course) {
            return res.status(404).json({
            success: false,
            error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours introuvable.',
            },
            request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return sendSuccess(res, course, 200)
    },

   async catalog(req: Request, res: Response) {
        const query = req.validated?.query as {
            page: number
            per_page: number
            search?: string
        }

        const result = await service.findPublished({
            page: query.page,
            perPage: query.per_page,
            search: query.search
        })

        return sendSuccess(res,result.courses,200,result.pagination)
    },

    async showPublished(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }

        const course = await service.findPublishedById(id)

        if (!course) {
            return res.status(404).json({
            success: false,
            error: {
                code: 'COURSE_NOT_FOUND',
                message: 'Cours introuvable.',
            },
            request_id: res.getHeader('x-request-id')?.toString() ?? null,
            })
        }

        return sendSuccess(res, course, 200)
    },

    async teacherCourses(req: Request, res: Response) {
        const { id } = req.validated?.params as { id: string }

        const courses = await service.findPublishedByTeacher(id)

        return sendSuccess(res, courses, 200)
    },

    async testCatalog(req: Request, res: Response) {
        const query = req.validated?.query as {
            page: number
            per_page: number
            search?: string
        }

        const result = await service.findPublished({
            page: query.page,
            perPage: query.per_page,
            search: query.search,
        })

        let user = undefined
        if (req.auth?.userId) {
            const userEntity = await userRepo.findById(req.auth.userId)
            if (userEntity) {
                user = userEntity.toSafeJSON()
            }
        }

        return res.status(200).json({
            success: true,
            cours: result.courses,
            extra: result.pagination,
            ...(user ? { user } : {}),
        })
    },

}
