import type { Transaction } from 'sequelize'
import { LiveParticipant } from './live-participant.model.js'
import { LiveQuiz, type LiveQuizOptions } from './live-quiz.model.js'
import { LiveQuizAnswer } from './live-quiz-answer.model.js'

export interface CreateLiveQuizRecord {
  liveSessionId: string
  question: string
  options: LiveQuizOptions
  correctOptionIndex: number
  durationSeconds: number
  startedAt: Date
  endsAt: Date
}

export interface CreateLiveQuizAnswerRecord {
  quizId: string
  participantId: string
  optionIndex: number
  isCorrect: boolean
  answeredAt: Date
}

export interface ILiveQuizRepository {
  createQuiz(
    data: CreateLiveQuizRecord,
    transaction: Transaction,
  ): Promise<LiveQuiz>

  findQuizById(
    quizId: string,
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null>

  findActiveQuiz(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null>

  findLatestQuiz(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null>

  listQuizzesBySession(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz[]>

  closeQuiz(
    quiz: LiveQuiz,
    closedAt: Date,
    transaction: Transaction,
  ): Promise<LiveQuiz>

  findAnswerByParticipant(
    quizId: string,
    participantId: string,
    transaction?: Transaction,
  ): Promise<LiveQuizAnswer | null>

  createAnswer(
    data: CreateLiveQuizAnswerRecord,
    transaction: Transaction,
  ): Promise<LiveQuizAnswer>

  listAnswersByQuiz(
    quizId: string,
    transaction?: Transaction,
  ): Promise<LiveQuizAnswer[]>
}

export class LiveQuizRepository implements ILiveQuizRepository {
  createQuiz(
    data: CreateLiveQuizRecord,
    transaction: Transaction,
  ): Promise<LiveQuiz> {
    return LiveQuiz.create(
      {
        ...data,
        status: 'active',
        closedAt: null,
      },
      { transaction },
    )
  }

  // Recherche limitée au live demandé.
  findQuizById(
    quizId: string,
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null> {
    return LiveQuiz.findOne({
      where: { id: quizId, liveSessionId },
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  // Le service clôturera les quiz dont la durée est dépassée.
  findActiveQuiz(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null> {
    return LiveQuiz.findOne({
      where: { liveSessionId, status: 'active' },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  findLatestQuiz(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz | null> {
    return LiveQuiz.findOne({
      where: { liveSessionId },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  listQuizzesBySession(
    liveSessionId: string,
    transaction?: Transaction,
  ): Promise<LiveQuiz[]> {
    return LiveQuiz.findAll({
      where: { liveSessionId },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      transaction,
    })
  }

  closeQuiz(
    quiz: LiveQuiz,
    closedAt: Date,
    transaction: Transaction,
  ): Promise<LiveQuiz> {
    return quiz.update(
      { status: 'closed', closedAt },
      { transaction },
    )
  }

  findAnswerByParticipant(
    quizId: string,
    participantId: string,
    transaction?: Transaction,
  ): Promise<LiveQuizAnswer | null> {
    return LiveQuizAnswer.findOne({
      where: { quizId, participantId },
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    })
  }

  createAnswer(
    data: CreateLiveQuizAnswerRecord,
    transaction: Transaction,
  ): Promise<LiveQuizAnswer> {
    return LiveQuizAnswer.create(data, { transaction })
  }

  listAnswersByQuiz(
    quizId: string,
    transaction?: Transaction,
  ): Promise<LiveQuizAnswer[]> {
    return LiveQuizAnswer.findAll({
      where: { quizId },
      include: [
        {
          model: LiveParticipant,
          as: 'participant',
          attributes: ['id', 'displayName', 'participantType'],
          required: true,
        },
      ],
      order: [['answeredAt', 'ASC'], ['id', 'ASC']],
      transaction,
    })
  }
}