import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { LiveSession } from './live-session.model.js'

export type LiveQuizStatus = 'active' | 'closed'
export type LiveQuizOptions = [string, string, string, string]

export class LiveQuiz extends Model<
  InferAttributes<LiveQuiz>,
  InferCreationAttributes<LiveQuiz>
> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare question: string
  declare options: LiveQuizOptions
  declare correctOptionIndex: number
  declare durationSeconds: CreationOptional<number>
  declare status: CreationOptional<LiveQuizStatus>
  declare startedAt: Date
  declare endsAt: Date
  declare closedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare liveSession?: NonAttribute<LiveSession>

  toSafeJSON() {
    return {
      id: this.id,
      live_session_id: this.liveSessionId,
      question: this.question,
      options: this.options,
      duration_seconds: this.durationSeconds,
      status: this.status,
      started_at: this.startedAt,
      ends_at: this.endsAt,
      closed_at: this.closedAt ?? null,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  toTeacherJSON() {
    return {
      ...this.toSafeJSON(),
      correct_option_index: this.correctOptionIndex,
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveQuiz {
    LiveQuiz.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },

        liveSessionId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'live_session_id',
          references: {
            model: 'live_sessions',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        question: {
          type: DataTypes.TEXT,
          allowNull: false,
        },

        options: {
          type: DataTypes.JSON,
          allowNull: false,
        },

        correctOptionIndex: {
          type: DataTypes.TINYINT.UNSIGNED,
          allowNull: false,
          field: 'correct_option_index',
          validate: {
            isInt: true,
            min: 0,
            max: 3,
          },
        },

        durationSeconds: {
          type: DataTypes.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 30,
          field: 'duration_seconds',
        },

        status: {
          type: DataTypes.ENUM('active', 'closed'),
          allowNull: false,
          defaultValue: 'active',
        },

        startedAt: {
          type: DataTypes.DATE(3),
          allowNull: false,
          field: 'started_at',
        },

        endsAt: {
          type: DataTypes.DATE(3),
          allowNull: false,
          field: 'ends_at',
        },

        closedAt: {
          type: DataTypes.DATE(3),
          allowNull: true,
          field: 'closed_at',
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
        tableName: 'live_quizzes',
        modelName: 'LiveQuiz',
        underscored: true,
      },
    )

    return LiveQuiz
  }
}