import { Router } from "express";
import { authenticate, authorize, requireVerifiedEmail } from "../../middlewares/authenticate.js";
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js";
import { courseIdParamsSchema, createCourseSchema, listCoursesSchema, testCoursesSchema, updateCourseSchema } from "./course.schema.js";
import { asyncHandler } from "../../shared/async-handler.js";
import { CourseController } from "./course.controller.js";
import { ModuleController } from '../modules/module.controller.js'
import { createModuleSchema, listModulesSchema } from '../modules/module.schema.js'
import { createLessonSchema, moduleIdParamsSchema } from "../lessons/lesson.schema.js";
import { LessonController } from "../lessons/lesson.controller.js";
import { EnrollmentController } from "../enrollments/enrollment.controller.js";
import { enrollStudentsBodySchema, enrollStudentsParamsSchema } from "../enrollments/enrollment.schema.js";

import { optionalAuthenticate } from '../../middlewares/optional-authenticate.js';

export const courseRouter = Router();


courseRouter.post('/',authenticate,requireVerifiedEmail,authorize('teacher','admin'),validateBody(createCourseSchema),asyncHandler(CourseController.create));
courseRouter.get('/catalog',validateQuery(listCoursesSchema),asyncHandler(CourseController.catalog));
courseRouter.get('/catalog/:id',validateParams(courseIdParamsSchema),asyncHandler(CourseController.showPublished));
courseRouter.get('/',authenticate,requireVerifiedEmail,authorize('teacher', 'admin'),asyncHandler(CourseController.index));
courseRouter.get('/:id',authenticate,requireVerifiedEmail,authorize('teacher','admin'),validateParams(courseIdParamsSchema),asyncHandler(CourseController.show));
courseRouter.patch('/:id',authenticate,requireVerifiedEmail,authorize('teacher','admin'),validateParams(courseIdParamsSchema),validateBody(updateCourseSchema),asyncHandler(CourseController.update));
courseRouter.delete('/:id',authenticate,requireVerifiedEmail,authorize('teacher','admin'),validateParams(courseIdParamsSchema),asyncHandler(CourseController.delete));
courseRouter.post('/:id/publish',authenticate,requireVerifiedEmail,authorize('teacher','admin'),validateParams(courseIdParamsSchema),asyncHandler(CourseController.publish));
courseRouter.post('/:id/modules',authenticate,requireVerifiedEmail,authorize('teacher', 'admin'),validateParams(courseIdParamsSchema),validateBody(createModuleSchema),asyncHandler(ModuleController.create));
courseRouter.post('/modules/:moduleId/lessons',authenticate,requireVerifiedEmail,authorize('teacher', 'admin'),validateParams(moduleIdParamsSchema),validateBody(createLessonSchema),asyncHandler(LessonController.create));
courseRouter.get('/:id/modules',optionalAuthenticate,validateParams(courseIdParamsSchema), validateQuery(listModulesSchema),asyncHandler(ModuleController.index));
courseRouter.get('/modules/:moduleId/lessons',optionalAuthenticate,validateParams(moduleIdParamsSchema),asyncHandler(LessonController.index));

export const testCourseRouter = Router();

testCourseRouter.get('/test/cours',authenticate,authorize('admin', 'learner', 'teacher'),validateQuery(testCoursesSchema),asyncHandler(CourseController.testCatalog));

testCourseRouter.post(
  [
    '/test/cours/:idCourse/enrols',
    '/test/cours/:idCourse/enrolls',
    '/test/course/:idCourse/enrols',
    '/test/course/:idCourse/enrolls',
  ],
  authenticate,
  authorize('admin', 'teacher'),
  validateParams(enrollStudentsParamsSchema),
  validateBody(enrollStudentsBodySchema),
  asyncHandler(EnrollmentController.enroll)
);

