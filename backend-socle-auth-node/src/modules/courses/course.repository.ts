import { Op } from 'sequelize'
import { Course, type CourseStatus, type CourseCategory } from './course.model.js'
import { ListCoursesInput } from './course.schema.js'

export interface CreateCourse {
  title: string
  description: string | null
  status?: CourseStatus
  category?: CourseCategory
  teacherId: string
}

export interface ICourseRepository {
  findAll(teacherId?: string): Promise<Course[]>
  findById(id: string): Promise<Course | null>
  create(data: CreateCourse): Promise<Course>
  delete(id: string): Promise<boolean>
  updateTitle(id: string, title: string): Promise<Course | null>
  findByTitleAndTeacher(title: string,teacherId: string): Promise<Course | null>
  update(id: string,data: {title?: string,description?: string | null, category?: CourseCategory},): Promise<Course | null>
  updateStatus(id: string,status: CourseStatus,): Promise<Course | null>
  findPublishedById(id: string): Promise<Course | null>
  findPublishedByTeacher(teacherId: string): Promise<Course[]>
  findPublished(input: ListCoursesInput): Promise<{ rows: Course[]; count: number }>
  
}

export class CourseRepository implements ICourseRepository {

  findAll(teacherId?: string): Promise<Course[]> {
    return Course.findAll({
      where: {
        ...(teacherId ? { teacherId } : {}),
        status: {
          [Op.ne]: 'ARCHIVE',
        },
      },
      order: [['createdAt', 'DESC'], ['id', 'ASC']],
    })
  }

  findById(id: string): Promise<Course | null> {
    return Course.findByPk(id)
  }

  create(data: CreateCourse): Promise<Course> {
    return Course.create({
      ...data,
      title: data.title.trim(),
    })
  }

  async delete(id: string): Promise<boolean> {
    const course = await this.findById(id)

    if (!course) {
      return false
    }

    await course.update({ status: 'ARCHIVE' })

    return true
  }

  async updateTitle(id: string, title: string): Promise<Course | null> {
    const course = await this.findById(id)

    return course
      ? course.update({ title: title.trim() })
      : null
  }

    findByTitleAndTeacher(title: string, teacherId: string): Promise<Course | null> {
        return Course.findOne({
            where: {
                title: title.trim(),
                teacherId,
                status: {
                    [Op.ne]: 'ARCHIVE',
                    },
            },
        })
    }

    async update(id: string,data: {title?: string,description?: string | null}): Promise<Course | null> {
        const course = await this.findById(id)

        if (!course) {
            return null
        }

        return course.update(data)
    }

    async updateStatus(id: string,status: CourseStatus,): Promise<Course | null> {
    const course = await this.findById(id)

    if (!course) {
        return null
    }

    return course.update({ status })
    }

    findPublished(input: ListCoursesInput): Promise<{rows:Course[],count:number}> {
        const searchTerm = input.search?.trim();
        const where: any = {
            status: 'PUBLIE',
        };

        if (searchTerm) {
            const categoryMap: Record<string, CourseCategory> = {
                '1': 'dev',
                'dev': 'dev',
                '2': 'data',
                'data': 'data',
                '3': 'other',
                'other': 'other',
            };

            const mappedCategory = categoryMap[searchTerm.toLowerCase()];

            const orConditions: any[] = [
                { title: { [Op.like]: `%${searchTerm}%` } },
                { description: { [Op.like]: `%${searchTerm}%` } },
            ];

            if (mappedCategory) {
                orConditions.push({ category: mappedCategory });
            }

            where[Op.or] = orConditions;
        }

        return Course.findAndCountAll({
            where,
            limit: input.perPage,
            offset: (input.page - 1) * input.perPage,
            order: [['createdAt','DESC']]
        });
    }

    findPublishedById(id: string): Promise<Course | null> {
    return Course.findOne({
        where: {
        id,
        status: 'PUBLIE',
        },
    })
    }

    findPublishedByTeacher(teacherId: string): Promise<Course[]> {
        return Course.findAll({
            where: {
            teacherId,
            status: 'PUBLIE',
            },
        })
    }

    
}
