import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { User } from '../modules/users/user.model.js'
import { Course } from '../modules/courses/course.model.js'
import { sequelize } from './sequelize.js'
import { Module } from '../modules/modules/module.model.js'
import { Lesson } from '../modules/lessons/lesson.model.js'
import { Enrollment } from '../modules/enrollments/enrollment.model.js'
import { LessonProgress } from '../modules/enrollments/lesson-progress.model.js'
import { LiveParticipant } from '../modules/lives/live-participant.model.js'
import { LiveSession } from '../modules/lives/live-session.model.js'
import { LiveQuiz } from '../modules/lives/live-quiz.model.js'
import { LiveQuizAnswer } from '../modules/lives/live-quiz-answer.model.js'

let initialized = false

export function initializeModels(): void {
  if (initialized) return

  User.initModel(sequelize);
  RefreshToken.initModel(sequelize);
  OneTimeToken.initModel(sequelize);
  AuthAuditEvent.initModel(sequelize);
  Course.initModel(sequelize);
  Module.initModel(sequelize);
  Lesson.initModel(sequelize);
  Enrollment.initModel(sequelize);
  LessonProgress.initModel(sequelize);
  LiveSession.initModel(sequelize);
  LiveParticipant.initModel(sequelize);
  LiveQuiz.initModel(sequelize)
  LiveQuizAnswer.initModel(sequelize)

  User.hasMany(RefreshToken, {
    foreignKey: 'userId',
    as: 'refreshTokens',
    onDelete: 'CASCADE',
  });

  RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  RefreshToken.belongsTo(RefreshToken, {
    foreignKey: 'replacedById',
    as: 'replacement',
  });

  User.hasMany(OneTimeToken, {
    foreignKey: 'userId',
    as: 'oneTimeTokens',
    onDelete: 'CASCADE',
  });

  OneTimeToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  User.hasMany(AuthAuditEvent, {
    foreignKey: 'userId',
    as: 'authAuditEvents',
    onDelete: 'SET NULL',
  });

  AuthAuditEvent.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  Course.belongsTo(User,{foreignKey:'teacherId', as: 'teacher'});

  User.hasMany(Course, {
    foreignKey: 'teacherId',
    as: 'courses',
    onDelete: 'RESTRICT',
  });

  Module.belongsTo(Course,{foreignKey: 'courseId',as: 'course'});
  Course.hasMany(Module, {
    foreignKey: 'courseId',
    as: 'modules',
    onDelete: 'RESTRICT',
  });

  Lesson.belongsTo(Module,{foreignKey: 'moduleId',as: 'module'});
  Module.hasMany(Lesson, {
    foreignKey: 'moduleId',
    as: 'lessons',
    onDelete: 'RESTRICT',
  });

  User.hasMany(Enrollment,{foreignKey:'userId',as: 'enrollments', onDelete:'RESTRICT'});
  Enrollment.belongsTo(User,{foreignKey: 'userId',as: 'user'});

  Course.hasMany(Enrollment,{foreignKey:'courseId',as: 'enrollments', onDelete:'RESTRICT'});
  Enrollment.belongsTo(Course,{foreignKey: 'courseId',as: 'course'});

  User.belongsToMany(Course, {through: Enrollment,foreignKey: 'userId',otherKey: 'courseId',as: 'enrolledCourses'});
  Course.belongsToMany(User, {through: Enrollment,foreignKey: 'courseId',otherKey: 'userId',as: 'students'});


  Enrollment.hasMany(LessonProgress, {
    foreignKey: 'enrollmentId', as: 'lessonProgress', onDelete: 'CASCADE',
  });
  LessonProgress.belongsTo(Enrollment, { foreignKey: 'enrollmentId', as: 'enrollment' });
  Lesson.hasMany(LessonProgress, {
    foreignKey: 'lessonId', as: 'lessonProgress', onDelete: 'CASCADE',
  });
  LessonProgress.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson' });

  User.hasMany(LiveSession, { foreignKey: 'teacherId', as: 'liveSessions', onDelete: 'RESTRICT' });
  LiveSession.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });
  Course.hasMany(LiveSession, { foreignKey: 'courseId', as: 'liveSessions', onDelete: 'RESTRICT' });
  LiveSession.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

  LiveSession.hasMany(LiveParticipant, {
    foreignKey: 'liveSessionId',
    as: 'participants',
    onDelete: 'CASCADE',
  });
  LiveParticipant.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' });

  User.hasMany(LiveParticipant, { foreignKey: 'userId', as: 'liveParticipations', onDelete: 'SET NULL' });
  LiveParticipant.belongsTo(User, { foreignKey: 'userId', as: 'user' });

    // Un live possède plusieurs quiz.
  LiveSession.hasMany(LiveQuiz, {
    foreignKey: 'liveSessionId',
    as: 'quizzes',
    onDelete: 'CASCADE',
  })

  LiveQuiz.belongsTo(LiveSession, {
    foreignKey: 'liveSessionId',
    as: 'liveSession',
  })

  // Un quiz possède plusieurs réponses.
  LiveQuiz.hasMany(LiveQuizAnswer, {
    foreignKey: 'quizId',
    as: 'answers',
    onDelete: 'CASCADE',
  })

  LiveQuizAnswer.belongsTo(LiveQuiz, {
    foreignKey: 'quizId',
    as: 'quiz',
  })

  // Un participant possède plusieurs réponses.
  LiveParticipant.hasMany(LiveQuizAnswer, {
    foreignKey: 'participantId',
    as: 'quizAnswers',
    onDelete: 'CASCADE',
  })

  LiveQuizAnswer.belongsTo(LiveParticipant, {
    foreignKey: 'participantId',
    as: 'participant',
  })

  initialized = true
}

export const Models = {
  User,
  RefreshToken,
  OneTimeToken,
  AuthAuditEvent,
  Course,
  Module,
  Lesson,
  Enrollment,
  LessonProgress,
  LiveSession,
  LiveParticipant,
  LiveQuiz,
  LiveQuizAnswer,

}
