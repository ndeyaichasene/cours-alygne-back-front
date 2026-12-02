import { Module } from './module.model.js'

export interface CreateModule {
  title: string
  description: string | null
  position: number
  courseId: string
}

export interface IModuleRepository {
  create(data: CreateModule): Promise<Module>
  findById(id: string): Promise<Module | null>
  findByTitleAndCourse(title: string,courseId: string): Promise<Module | null>
  findByCourseId(courseId: string,page: number,perPage: number,): Promise<{ rows: Module[]; count: number }>
}

export class ModuleRepository implements IModuleRepository {
  create(data: CreateModule): Promise<Module> {
    return Module.create({
      ...data,
      title: data.title.trim(),
    })
  }

  findById(id: string): Promise<Module | null> {
    return Module.findByPk(id)
  }

  findByTitleAndCourse(title: string,courseId: string,): Promise<Module | null> {
    return Module.findOne({
      where: {
        title: title.trim(),
        courseId,
      },
    });
  }

  findByCourseId(courseId: string,page: number,perPage: number,): Promise<{ rows: Module[]; count: number }> {
  return Module.findAndCountAll({
    where: { courseId },
    limit: perPage,
    offset: (page - 1) * perPage,
    order: [['position', 'ASC'], ['id', 'ASC']],
  })
}
}