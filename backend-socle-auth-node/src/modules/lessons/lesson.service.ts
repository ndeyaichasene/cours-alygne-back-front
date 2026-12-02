import {
  LessonRepository,
  type ILessonRepository,
} from './lesson.repository.js'

import {
  ModuleRepository,
  type IModuleRepository,
} from '../modules/module.repository.js'

import {
  CourseRepository,
  type ICourseRepository,
} from '../courses/course.repository.js'

import { ConflictError } from '../../shared/errors.js'
import { getCourseReadAccess, type CourseReader } from '../courses/course-access.js'
import { canManageCourse } from '../courses/course-permissions.js'

export interface CreateLessonInput {
  title: string
  content: string
  video_url?: string | null
  position: number
}

export class LessonService {
  constructor(
    private readonly lessons: ILessonRepository = new LessonRepository(),
    private readonly modules: IModuleRepository = new ModuleRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
  ) {}

    async create(actorId: string,moduleId: string,input: CreateLessonInput) {
        const module = await this.modules.findById(moduleId)

        if (!module) {
            return null
        }

        const course = await this.courses.findById(module.courseId)

        if (!course || course.teacherId !== actorId) {
            return null
        }

        if (course.status === 'ARCHIVE') {
        throw new ConflictError(
            'Impossible d’ajouter une leçon à un cours archivé.',
            undefined,
            'COURSE_NOT_EDITABLE',
        )
        }

        const existingLesson = await this.lessons.findByTitleAndModule(input.title,moduleId);

        if (existingLesson) {
        throw new ConflictError(
            'Ce module possède déjà une leçon avec ce titre.',
            undefined,
            'LESSON_ALREADY_EXISTS',
        )
        }

        const lesson = await this.lessons.create({
          title: input.title,
          content: input.content,
          video_url: input.video_url ?? null,
          position: input.position,
          moduleId,
        });

        return lesson.toSafeJSON();
    }

    async findPublishedByModule(moduleId: string, actor?: CourseReader) {
      const module = await this.modules.findById(moduleId)
      if (!module) return null

      const access = await getCourseReadAccess(module.courseId, actor)
      if (!access) return null

      if (!access.canViewAll && module.id !== access.firstModuleId) return []

      const lessons = await this.lessons.findByModuleId(moduleId)
      return lessons.map(lesson => lesson.toSafeJSON())
    }
}
