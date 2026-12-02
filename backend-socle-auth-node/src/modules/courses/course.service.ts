import {
  CourseRepository,
  type ICourseRepository,
} from './course.repository.js'
import type { CourseCategory } from './course.model.js'
import type { UserRole } from '../users/user.model.js'
import { canManageCourse } from './course-permissions.js'

import { ConflictError } from '../../shared/errors.js'
import type { ListCoursesInput, UpdateCourseInput } from './course.schema.js'

export interface CreateCourseInput {
  title: string
  description: string | null
  category?: CourseCategory
}

export class CourseService {
    constructor(private readonly courses: ICourseRepository = new CourseRepository()) {}

    async create(actorId: string, input: CreateCourseInput) {
        
        const existingCourse = await this.courses.findByTitleAndTeacher(input.title,actorId);
        
        if (existingCourse) {
        throw new ConflictError(
            'Vous possédez déjà un cours actif avec ce titre.',
            undefined,
            'COURSE_ALREADY_EXISTS',
        )
        }

        
        const course = await this.courses.create({
        title: input.title,
        description: input.description,
        teacherId: actorId,
        status: 'BROUILLON',
        category: input.category ?? 'other',
        });

        
        return course.toSafeJSON()
    }

    async findAll(actorId: string, role: UserRole = 'teacher'){
        if (role !== 'admin' && role !== 'teacher') return []
        const courses = await this.courses.findAll(role === 'admin' ? undefined : actorId)

        return courses.map(course => course.toSafeJSON());
        
    }

    async findById(actorId: string, id: string, role: UserRole = 'teacher'){
        const course = await this.courses.findById(id)

        if (!course || !canManageCourse(course, actorId, role) || course.status === 'ARCHIVE') {
            return null;
        }
        return course.toSafeJSON();
    }

    async update(actorId: string, id: string,input: UpdateCourseInput, role: UserRole = 'teacher') {

    const course = await this.courses.findById(id)
    
    if (!course || !canManageCourse(course, actorId, role)) {
        return null
    }

    if (course.status === 'ARCHIVE') {
        throw new ConflictError(
        'Un cours archivé ne peut plus être modifié.',
        undefined,
        'COURSE_NOT_EDITABLE',
        )
    }

    if (input.title !== undefined && input.title !== course.title) {
        const existingCourse = await this.courses.findByTitleAndTeacher(
        input.title,
        course.teacherId,
        )

        if (existingCourse && existingCourse.id !== id) {
        throw new ConflictError(
            'Le créateur de ce cours possède déjà un cours actif avec ce titre.',
            undefined,
            'COURSE_ALREADY_EXISTS',
        )
        }
    }

    const updatedCourse = await this.courses.update(id, input)

    return updatedCourse?.toSafeJSON() ?? null
    }

    async delete(actorId: string, id: string, role: UserRole = 'teacher') {
    const course = await this.courses.findById(id)

    if (!course || !canManageCourse(course, actorId, role)) {
        return false
    }

    if (course.status === 'ARCHIVE') {
        throw new ConflictError(
        'Ce cours est déjà archivé.',
        undefined,
        'COURSE_NOT_ARCHIVABLE',
        )
    }

    return this.courses.delete(id)
    }

    async publish(actorId: string, id: string, role: UserRole = 'teacher') {
    const course = await this.courses.findById(id)

    if (!course || !canManageCourse(course, actorId, role)) {
        return null
    }

    if (course.status !== 'BROUILLON') {
        throw new ConflictError(
        'Seul un cours en brouillon peut être publié.',
        undefined,
        'COURSE_NOT_PUBLISHABLE',
        )
    }

    const publishedCourse = await this.courses.updateStatus(
        id,
        'PUBLIE',
    )

    return publishedCourse?.toSafeJSON() ?? null
    }

    async findPublished(input: ListCoursesInput) {
        const result = await this.courses.findPublished(input)

        return {
            courses: result.rows.map(course => course.toSafeJSON()),
            pagination: {
                page: input.page,
                per_page: input.perPage,
                total: result.count,
                total_pages: Math.ceil(result.count / input.perPage),
                
            }
        }
    }

    async findPublishedById(id: string) {
        const course = await this.courses.findPublishedById(id)

        if (!course) {
            return null
        }

        return course.toSafeJSON()
    }

    async findPublishedByTeacher(teacherId: string) {
        const courses = await this.courses.findPublishedByTeacher(teacherId)

        return courses.map(course => course.toSafeJSON())
    }
}
