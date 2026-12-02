import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { LiveQuiz } from './live-quiz.model.js'
import type { LiveParticipant } from './live-participant.model.js'

export class LiveQuizAnswer extends Model<
  InferAttributes<LiveQuizAnswer>,
  InferCreationAttributes<LiveQuizAnswer>
> {
  declare id: CreationOptional<string>
  declare quizId: string
  declare participantId: string
  declare optionIndex: number
  declare isCorrect: boolean
  declare answeredAt: Date
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare quiz?: NonAttribute<LiveQuiz>
  declare participant?: NonAttribute<LiveParticipant>

  // Confirme la réponse sans révéler le résultat pendant le quiz.
  toSafeJSON() {
    return {
      id: this.id,
      quiz_id: this.quizId,
      participant_id: this.participantId,
      option_index: this.optionIndex,
      answered_at: this.answeredAt,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  // À utiliser après vérification des droits du professeur.
  toTeacherJSON() {
    return {
      ...this.toSafeJSON(),
      is_correct: this.isCorrect,
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveQuizAnswer {
    LiveQuizAnswer.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },

        quizId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'quiz_id',
          references: {
            model: 'live_quizzes',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        participantId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'participant_id',
          references: {
            model: 'live_participants',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        optionIndex: {
          type: DataTypes.TINYINT.UNSIGNED,
          allowNull: false,
          field: 'option_index',
          validate: {
            isInt: true,
            min: 0,
            max: 3,
          },
        },

        isCorrect: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          field: 'is_correct',
        },

        answeredAt: {
          type: DataTypes.DATE(3),
          allowNull: false,
          field: 'answered_at',
        },

        createdAt: {
          type: DataTypes.DATE(3),
          allowNull: false,
          field: 'created_at',
        },

        updatedAt: {
          type: DataTypes.DATE(3),
          allowNull: false,
          field: 'updated_at',
        },
      },
      {
        sequelize,
        tableName: 'live_quiz_answers',
        modelName: 'LiveQuizAnswer',
        underscored: true,
        indexes: [
          {
            unique: true,
            name: 'uq_live_quiz_answers_quiz_participant',
            fields: ['quiz_id', 'participant_id'],
          },
        ],
      },
    )

    return LiveQuizAnswer
  }
}