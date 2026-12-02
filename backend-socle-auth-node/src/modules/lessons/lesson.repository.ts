import { Lesson } from './lesson.model.js'

export interface CreateLesson {
  title: string
  content: string
  video_url?: string | null
  position: number
  moduleId: string
}

export interface ILessonRepository {
  create(data: CreateLesson): Promise<Lesson>
  findById(id: string): Promise<Lesson | null>
  findByTitleAndModule(title: string,moduleId: string): Promise<Lesson | null>
  findByModuleId(moduleId: string): Promise<Lesson[]>
}

export class LessonRepository implements ILessonRepository {
  create(data: CreateLesson): Promise<Lesson> {
    return Lesson.create({
      ...data,
      title: data.title.trim(),
    })
  }

  findById(id: string): Promise<Lesson | null> {
    return Lesson.findByPk(id)
  }

  findByTitleAndModule(title: string,moduleId: string,): Promise<Lesson | null> {
    return Lesson.findOne({
      where: {
        title: title.trim(),
        moduleId,
      },
    })
  }

  findByModuleId(moduleId: string): Promise<Lesson[]> {
    return Lesson.findAll({
        where: { moduleId },
        order: [['position', 'ASC']],
    })
  }
}