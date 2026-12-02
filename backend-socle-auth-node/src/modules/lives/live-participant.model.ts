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
import type { LiveSession } from './live-session.model.js'

export type LiveParticipantType = 'teacher' | 'learner' | 'guest'
export type LiveParticipantStatus = 'waiting' | 'admitted' | 'rejected'
export type LivePresentationStatus = 'none' | 'pending' | 'approved' | 'rejected'

export class LiveParticipant extends Model<
  InferAttributes<LiveParticipant>,
  InferCreationAttributes<LiveParticipant>
> {
  declare id: string
  declare liveSessionId: string
  declare userId: string | null
  declare displayName: string
  declare email: string | null
  declare participantType: LiveParticipantType
  declare status: CreationOptional<LiveParticipantStatus>
  declare presentationStatus: CreationOptional<LivePresentationStatus>
  declare ticketHash: string | null
  declare ticketExpiresAt: Date | null
  declare livekitIdentity: string
  declare admittedAt: Date | null
  declare rejectedAt: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare liveSession?: NonAttribute<LiveSession>
  declare user?: NonAttribute<User>

  toSafeJSON() {
    return {
      id: this.id,
      live_session_id: this.liveSessionId,
      user_id: this.userId,
      display_name: this.displayName,
      email: this.email,
      participant_type: this.participantType,
      status: this.status,
      presentation_status: this.presentationStatus,
      livekit_identity: this.livekitIdentity,
      admitted_at: this.admittedAt,
      rejected_at: this.rejectedAt,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveParticipant {
    LiveParticipant.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
        userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
        displayName: { type: DataTypes.STRING(120), allowNull: false, field: 'display_name' },
        email: { type: DataTypes.STRING(255), allowNull: true },
        participantType: {
          type: DataTypes.ENUM('teacher', 'learner', 'guest'),
          allowNull: false,
          field: 'participant_type',
        },
        status: {
          type: DataTypes.ENUM('waiting', 'admitted', 'rejected'),
          allowNull: false,
          defaultValue: 'waiting',
        },
        presentationStatus: {
          type: DataTypes.ENUM('none', 'pending', 'approved', 'rejected'),
          allowNull: false,
          defaultValue: 'none',
          field: 'presentation_status',
        },
        ticketHash: { type: DataTypes.STRING(128), allowNull: true, unique: true, field: 'ticket_hash' },
        ticketExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'ticket_expires_at' },
        livekitIdentity: { type: DataTypes.STRING(160), allowNull: false, field: 'livekit_identity' },
        admittedAt: { type: DataTypes.DATE, allowNull: true, field: 'admitted_at' },
        rejectedAt: { type: DataTypes.DATE, allowNull: true, field: 'rejected_at' },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'live_participants',
        modelName: 'LiveParticipant',
        underscored: true,
      },
    )

    return LiveParticipant
  }
}
