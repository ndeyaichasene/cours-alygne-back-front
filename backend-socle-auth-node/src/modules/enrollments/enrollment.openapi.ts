const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const uuid = { type: 'string', format: 'uuid' }
const date = { type: 'string', format: 'date-time' }
const json = (schema: unknown) => ({ content: { 'application/json': { schema } } })
const input = (name: string) => ({ required: true, ...json(ref(name)) })
const pathParam = (name: string) => ({ name, in: 'path', required: true, schema: uuid })
const pagination = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 1000000, default: 1 } },
  { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
]
const errors = {
  '400': { description: 'Données invalides ou leçon appartenant à un autre cours', ...json(ref('ApiError')) },
  '401': { description: 'Authentification requise', ...json(ref('ApiError')) },
  '403': { description: 'Rôle, propriétaire ou adresse email non autorisé', ...json(ref('ApiError')) },
  '404': { description: 'Cours, inscription, apprenant ou leçon introuvable', ...json(ref('ApiError')) },
}
const secured = { tags: ['Enrollments'], security: [{ bearerAuth: [] }] }
const success = (data: unknown, paginated = false) => ({
  type: 'object', required: paginated ? ['success', 'data', 'meta'] : ['success', 'data'],
  properties: {
    success: { type: 'boolean', const: true }, data,
    ...(paginated ? { meta: ref('EnrollmentPagination') } : {}),
  },
})
const conflict = { description: 'Apprenant déjà inscrit ou cours non publié', ...json(ref('ApiError')) }

export const enrollmentOpenApiSchemas = {
  Enrollment: {
    type: 'object', required: ['id', 'userId', 'courseId', 'created_at', 'updated_at'],
    properties: { id: uuid, userId: uuid, courseId: uuid, created_at: date, updated_at: date },
  },
  EnrollmentStudentInput: {
    oneOf: [
      {
        type: 'object', required: ['userId'], additionalProperties: false,
        properties: { userId: uuid },
      },
      {
        type: 'object', required: ['email'], additionalProperties: false,
        properties: { email: { type: 'string', format: 'email', maxLength: 190 } },
      },
    ],
  },
  LessonProgressInput: {
    type: 'object', required: ['completed'], additionalProperties: false,
    properties: { completed: { type: 'boolean', examples: [true, false] } },
  },
  LessonProgress: {
    type: 'object',
    required: ['id', 'enrollmentId', 'lessonId', 'completed', 'completed_at', 'created_at', 'updated_at'],
    properties: {
      id: uuid, enrollmentId: uuid, lessonId: uuid, completed: { type: 'boolean' },
      completed_at: { anyOf: [date, { type: 'null' }] }, created_at: date, updated_at: date,
    },
  },
  EnrollmentStudent: {
    allOf: [ref('Enrollment'), {
      type: 'object', required: ['user'], properties: {
        user: {
          type: 'object', required: ['id', 'name', 'email', 'role'],
          properties: {
            id: uuid, name: { type: 'string' }, email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['learner', 'teacher', 'admin'] },
          },
        },
      },
    }],
  },
MyEnrollment: {
  allOf: [
    ref('Enrollment'),
    {
      type: 'object',
      required: [
        'course',
        'lessonProgress',
        'progress',
      ],
      properties: {
        course: ref('Course'),
        lessonProgress: {
          type: 'array',
          items: ref('LessonProgress'),
        },
        progress: ref('CourseProgress'),
      },
    },
  ],
},
  EnrollmentPagination: {
    type: 'object', required: ['page', 'per_page', 'total', 'total_pages'],
    properties: {
      page: { type: 'integer' }, per_page: { type: 'integer' },
      total: { type: 'integer' }, total_pages: { type: 'integer' },
    },
  },

   CourseProgress: {
        type: 'object',
        required: [
            'totalLessons',
            'completedLessons',
            'percentage',
            'status',
        ],
        properties: {
            totalLessons: {
            type: 'integer',
            minimum: 0,
            },
            completedLessons: {
            type: 'integer',
            minimum: 0,
            },
            percentage: {
            type: 'integer',
            minimum: 0,
            maximum: 100,
            },
            status: {
            type: 'string',
            enum: ['NOT_STARTED','IN_PROGRESS','COMPLETED'],
            },
        },
    },
}

export const enrollmentOpenApiPaths = {
  '/courses/{courseId}/enroll': {
    post: {
      ...secured, operationId: 'selfEnroll', summary: 'Auto-inscription',
      description: 'Apprenant connecté avec email vérifié. Cours publié. Aucun body nécessaire.',
      parameters: [pathParam('courseId')],
      responses: { ...errors,
        '201': { description: 'Inscription créée', ...json(success(ref('Enrollment'))) },
        '409': conflict,
      },
    },
  },
  '/courses/{courseId}/enrollments': {
    get: {
      ...secured, operationId: 'listCourseEnrollments', summary: 'Liste les inscrits',
      description: 'Administrateur ou enseignant propriétaire du cours, avec email vérifié.',
      parameters: [pathParam('courseId'), ...pagination],
      responses: { ...errors,
        '200': { description: 'Liste paginée des inscriptions', ...json(success({ type: 'array', items: ref('EnrollmentStudent') }, true)) },
      },
    },
    post: {
      ...secured, operationId: 'enrollStudent', summary: 'Inscrit un apprenant',
      description: 'Administrateur ou enseignant propriétaire. Apprenant actif et cours publié. Email de l’acteur vérifié.',
      parameters: [pathParam('courseId')], requestBody: input('EnrollmentStudentInput'),
      responses: { ...errors,
        '201': { description: 'Inscription créée', ...json(success(ref('Enrollment'))) },
        '409': conflict,
      },
    },
  },
  '/enrollments/me': {
    get: {
      ...secured, operationId: 'myEnrollments', summary: 'Mes inscriptions',
      description: 'Uniquement les inscriptions du compte connecté avec email vérifié. Une leçon absente de lessonProgress est non terminée.',
      parameters: pagination,
      responses: { ...errors,
        '200': { description: 'Inscriptions, cours et progression par leçon', ...json(success({ type: 'array', items: ref('MyEnrollment') }, true)) },
      },
    },
  },
    '/enrollments/{enrollmentId}/lessons/{lessonId}/progress': {
        put: {
        ...secured, operationId: 'updateLessonProgress', summary: 'Met à jour la progression',
        description: 'Apprenant propriétaire de l’inscription, avec email vérifié. La leçon doit appartenir au cours. true termine la leçon, false annule la complétion. PUT répété : même ligne et même date si état identique.',
        parameters: [pathParam('enrollmentId'), pathParam('lessonId')], requestBody: input('LessonProgressInput'),
        responses: { ...errors,
            '200': { description: 'Progression enregistrée', ...json(success(ref('LessonProgress'))) },
        },
        },
    },


}
