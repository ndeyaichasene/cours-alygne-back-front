import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { User } from '../users/user.model.js'
import type { Course } from '../courses/course.model.js'
import { LIVE_DEFAULT_CAPACITY } from './live.constants.js'

export type LiveAccessMode = 'enrolled_only' | 'public_direct' | 'public_waiting_room'
export type LiveSessionStatus = 'scheduled' | 'live' | 'ended'

export class LiveSession extends Model<
  InferAttributes<LiveSession>,
  InferCreationAttributes<LiveSession>
> {
  declare id: string
  declare teacherId: string
  declare courseId: CreationOptional<string | null>
  declare title: string
  declare description: string | null
  declare slug: string
  declare accessMode: LiveAccessMode
  declare status: CreationOptional<LiveSessionStatus>
  declare livekitRoomName: string
  declare scheduledAt: Date | null
  declare scheduledEndAt: CreationOptional<Date | null>
  declare maxParticipants: CreationOptional<number>
  declare startedAt: Date | null
  declare endedAt: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare teacher?: NonAttribute<User>
  declare course?: NonAttribute<Course>

  toSafeJSON() {
    return {
      id: this.id,
      teacher_id: this.teacherId,
      course_id: this.courseId,
      course: this.course ? { id: this.course.id, title: this.course.title } : null,
      max_participants: this.maxParticipants ?? LIVE_DEFAULT_CAPACITY,
      title: this.title,
      description: this.description,
      slug: this.slug,
      access_mode: this.accessMode,
      status: this.status,
      livekit_room_name: this.livekitRoomName,
      scheduled_at: this.scheduledAt,
      scheduled_end_at: this.scheduledEndAt ?? null,
      started_at: this.startedAt,
      ended_at: this.endedAt,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveSession {
    LiveSession.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        teacherId: { type: DataTypes.UUID, allowNull: false, field: 'teacher_id' },
        courseId: { type: DataTypes.UUID, allowNull: true, field: 'course_id' },
        title: { type: DataTypes.STRING(160), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
        accessMode: {
          type: DataTypes.ENUM('enrolled_only', 'public_direct', 'public_waiting_room'),
          allowNull: false,
          defaultValue: 'enrolled_only',
          field: 'access_mode',
        },
        status: {
          type: DataTypes.ENUM('scheduled', 'live', 'ended'),
          allowNull: false,
          defaultValue: 'scheduled',
        },
        livekitRoomName: {
          type: DataTypes.STRING(160),
          allowNull: false,
          unique: true,
          field: 'livekit_room_name',
        },
        scheduledAt: { type: DataTypes.DATE, allowNull: true, field: 'scheduled_at' },
        scheduledEndAt: { type: DataTypes.DATE, allowNull: true, field: 'scheduled_end_at' },
        maxParticipants: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: LIVE_DEFAULT_CAPACITY, field: 'max_participants' },
        startedAt: { type: DataTypes.DATE, allowNull: true, field: 'started_at' },
        endedAt: { type: DataTypes.DATE, allowNull: true, field: 'ended_at' },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'live_sessions',
        modelName: 'LiveSession',
        underscored: true,
      },
    )

    return LiveSession
  }
}
