import {
  ModuleRepository,
  type IModuleRepository,
} from './module.repository.js'

import {
  CourseRepository,
  type ICourseRepository,
} from '../courses/course.repository.js'

import { ConflictError } from '../../shared/errors.js'
import { Lesson } from '../lessons/lesson.model.js'
import { getCourseReadAccess, type CourseReader } from '../courses/course-access.js'
import { canManageCourse } from '../courses/course-permissions.js'
import type { UserRole } from '../users/user.model.js'

export interface CreateModuleInput {
  title: string
  description: string | null
  position: number
}

export class ModuleService {
  constructor(
    private readonly modules: IModuleRepository = new ModuleRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
  ) {}

    async create(actorId: string,courseId: string,input: CreateModuleInput, role: UserRole = 'teacher') 
    {
        const course = await this.courses.findById(courseId)

        if (!course || !canManageCourse(course, actorId, role)) {
        return null
        }

        if (course.status === 'ARCHIVE') {
        throw new ConflictError(
            'Impossible d’ajouter un module à un cours archivé.',
            undefined,
            'COURSE_NOT_EDITABLE',
        )
        }

        const existingModule = await this.modules.findByTitleAndCourse(
        input.title,
        courseId,
        )

        if (existingModule) {
        throw new ConflictError(
            'Ce cours possède déjà un module avec ce titre.',
            undefined,
            'MODULE_ALREADY_EXISTS',
        )
        }

        const module = await this.modules.create({
        title: input.title,
        description: input.description,
        position: input.position,
        courseId,
        })

        return module.toSafeJSON()
    }

    async findPublishedByCourse(
      courseId: string,
      page: number,
      perPage: number,
      actor?: CourseReader,
    ) {
      const access = await getCourseReadAccess(courseId, actor)
      if (!access) return null

      const result = await this.modules.findByCourseId(courseId, page, perPage)
      const modules = await Promise.all(result.rows.map(async module => ({
        ...module.toSafeJSON(),
        isPreview: module.id === access.firstModuleId,
        locked: !access.canViewAll && module.id !== access.firstModuleId,
        lessonCount: await Lesson.count({ where: { moduleId: module.id } }),
      })))

      return {
        modules,
        pagination: {
          page,
          per_page: perPage,
          total: result.count,
          total_pages: Math.ceil(result.count / perPage),
        },
      }
    }
}
