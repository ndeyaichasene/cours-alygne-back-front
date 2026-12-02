import type { Transaction } from 'sequelize'
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'
import type { LiveQuiz } from './live-quiz.model.js'
import {
  LiveQuizRepository,
  type ILiveQuizRepository,
} from './live-quiz.repository.js'
import type {
  CreateLiveQuizInput,
  SubmitLiveQuizAnswerInput,
} from './live-quiz.schema.js'
import type { LiveSession } from './live-session.model.js'
import { LiveService, type LiveActor } from './live.service.js'

export class LiveQuizService {
  constructor(
    private readonly quizzes: ILiveQuizRepository = new LiveQuizRepository(),
    private readonly lives: LiveService = new LiveService(),
  ) {}

  private deadline(quiz: LiveQuiz, session: LiveSession): number {
    return Math.min(
      quiz.endsAt.getTime(),
      session.scheduledEndAt?.getTime() ?? Infinity,
    )
  }

  private async requireQuiz(
    quizId: string,
    sessionId: string,
    transaction: Transaction,
  ): Promise<LiveQuiz> {
    const quiz = await this.quizzes.findQuizById(
      quizId,
      sessionId,
      transaction,
    )

    if (!quiz) {
      throw new NotFoundError('Quiz introuvable dans ce live.')
    }

    return quiz
  }

  private async closeIfExpired(
    quiz: LiveQuiz,
    session: LiveSession,
    transaction: Transaction,
  ): Promise<LiveQuiz> {
    const now = Date.now()
    const deadline = this.deadline(quiz, session)

    if (
      quiz.status === 'active' &&
      (session.status === 'ended' || now >= deadline)
    ) {
      const stoppedAt = session.status === 'ended'
        ? session.endedAt?.getTime() ?? now
        : now

      return this.quizzes.closeQuiz(
        quiz,
        new Date(Math.min(now, deadline, stoppedAt)),
        transaction,
      )
    }

    return quiz
  }

  async launchQuiz(
    sessionId: string,
    actor: LiveActor,
    input: CreateLiveQuizInput,
  ) {
    return this.lives.withOwnerTeacherSession(
      sessionId,
      actor,
      async (session, transaction) => {
        const active = await this.quizzes.findActiveQuiz(
          session.id,
          transaction,
        )

        if (active) {
          const current = await this.closeIfExpired(
            active,
            session,
            transaction,
          )

          if (current.status === 'active') {
            throw new ConflictError(
              'Terminez le quiz en cours avant d’en lancer un autre.',
              undefined,
              'LIVE_QUIZ_ALREADY_ACTIVE',
            )
          }
        }

        const now = Date.now()

        const endsAt = Math.min(
          now + input.duration_seconds * 1000,
          session.scheduledEndAt?.getTime() ?? now,
        )

        if (!Number.isFinite(endsAt) || endsAt <= now) {
          throw new ConflictError(
            'Le live est terminé.',
            undefined,
            'LIVE_ENDED',
          )
        }

        const quiz = await this.quizzes.createQuiz(
          {
            liveSessionId: session.id,
            question: input.question,
            options: input.options,
            correctOptionIndex: input.correct_option_index,
            durationSeconds: input.duration_seconds,
            startedAt: new Date(now),
            endsAt: new Date(endsAt),
          },
          transaction,
        )

        return {
          quiz: quiz.toTeacherJSON(),
          server_now: new Date(),
        }
      },
    )
  }

  async closeQuiz(
    sessionId: string,
    quizId: string,
    actor: LiveActor,
  ) {
    return this.lives.withOwnerTeacherSession(
      sessionId,
      actor,
      async (session, transaction) => {
        let quiz = await this.requireQuiz(
          quizId,
          session.id,
          transaction,
        )

        if (quiz.status === 'active') {
          quiz = await this.quizzes.closeQuiz(
            quiz,
            new Date(
              Math.min(Date.now(), this.deadline(quiz, session)),
            ),
            transaction,
          )
        }

        return {
          quiz: quiz.toTeacherJSON(),
          server_now: new Date(),
        }
      },
    )
  }

  async listTeacherQuizzes(
    sessionId: string,
    actor: LiveActor,
  ) {
    return this.lives.withOwnerTeacherSession(
      sessionId,
      actor,
      async (session, transaction) => {
        const quizzes = await this.quizzes.listQuizzesBySession(
          session.id,
          transaction,
        )

        const history = []

        for (const quiz of quizzes) {
          const updated = await this.closeIfExpired(
            quiz,
            session,
            transaction,
          )

          history.push(updated.toTeacherJSON())
        }

        return {
          quizzes: history,
          server_now: new Date(),
        }
      },
      { requireLive: false },
    )
  }

  async getTeacherResults(
    sessionId: string,
    quizId: string,
    actor: LiveActor,
  ) {
    return this.lives.withOwnerTeacherSession(
      sessionId,
      actor,
      async (session, transaction) => {
        const found = await this.requireQuiz(
          quizId,
          session.id,
          transaction,
        )

        const quiz = await this.closeIfExpired(
          found,
          session,
          transaction,
        )

        const answers = await this.quizzes.listAnswersByQuiz(
          quiz.id,
          transaction,
        )

        return {
          quiz: quiz.toTeacherJSON(),

          total_answers: answers.length,

          correct_answers: answers.filter(
            answer => answer.isCorrect,
          ).length,

          option_counts: quiz.options.map((_, index) =>
            answers.filter(
              answer => answer.optionIndex === index,
            ).length,
          ),

          answers: answers.map(answer => ({
            ...answer.toTeacherJSON(),
            participant: answer.participant
              ? {
                  id: answer.participant.id,
                  display_name: answer.participant.displayName,
                }
              : null,
          })),

          server_now: new Date(),
        }
      },
      { requireLive: false },
    )
  }

  async getCurrentQuiz(ticket: string) {
    return this.lives.withAdmittedParticipant(
      ticket,
      async (participant, session, transaction) => {
        const found =
          await this.quizzes.findActiveQuiz(session.id, transaction)
          ?? await this.quizzes.findLatestQuiz(session.id, transaction)

        if (!found) {
          return {
            quiz: null,
            answer: null,
            server_now: new Date(),
          }
        }

        const answer = await this.quizzes.findAnswerByParticipant(
          found.id,
          participant.id,
          transaction,
        )

        const quiz = await this.closeIfExpired(
          found,
          session,
          transaction,
        )

        const closed = quiz.status === 'closed'

        return {
          quiz: {
            ...quiz.toSafeJSON(),
            ...(closed
              ? { correct_option_index: quiz.correctOptionIndex }
              : {}),
          },

          answer: answer
            ? {
                ...answer.toSafeJSON(),
                ...(closed ? { is_correct: answer.isCorrect } : {}),
              }
            : null,

          server_now: new Date(),
        }
      },
    )
  }

  async submitAnswer(
    quizId: string,
    input: SubmitLiveQuizAnswerInput,
  ) {
    return this.lives.withAdmittedParticipant(
      input.ticket,
      async (participant, session, transaction) => {
        if (participant.participantType === 'teacher') {
          throw new ForbiddenError(
            'Le professeur anime le quiz et ne peut pas y répondre.',
            'LIVE_QUIZ_TEACHER_CANNOT_ANSWER',
          )
        }

        const quiz = await this.requireQuiz(
          quizId,
          session.id,
          transaction,
        )

        const previous = await this.quizzes.findAnswerByParticipant(
          quiz.id,
          participant.id,
          transaction,
        )

        // Vérification juste avant l’enregistrement.
        const now = Date.now()

        if (
          quiz.status !== 'active' ||
          now < quiz.startedAt.getTime() ||
          now >= this.deadline(quiz, session)
        ) {
          throw new ConflictError(
            'Ce quiz n’accepte plus de réponses.',
            undefined,
            'LIVE_QUIZ_CLOSED',
          )
        }

        if (previous) {
          throw new ConflictError(
            'Vous avez déjà répondu à ce quiz.',
            undefined,
            'LIVE_QUIZ_ALREADY_ANSWERED',
          )
        }

        const answer = await this.quizzes.createAnswer(
          {
            quizId: quiz.id,
            participantId: participant.id,
            optionIndex: input.option_index,
            isCorrect: input.option_index === quiz.correctOptionIndex,
            answeredAt: new Date(now),
          },
          transaction,
        )

        return {
          answer: answer.toSafeJSON(),
          server_now: new Date(),
        }
      },
    )
  }
}