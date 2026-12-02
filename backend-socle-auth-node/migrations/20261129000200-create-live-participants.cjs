'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_participants', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      live_session_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'live_sessions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      display_name: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      participant_type: {
        type: Sequelize.ENUM('teacher', 'learner', 'guest'),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('waiting', 'admitted', 'rejected'),
        allowNull: false,
        defaultValue: 'waiting',
      },
      presentation_status: {
        type: Sequelize.ENUM('none', 'pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'none',
      },
      ticket_hash: {
        type: Sequelize.STRING(128),
        allowNull: true,
        unique: true,
      },
      ticket_expires_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      livekit_identity: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      admitted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      rejected_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    }, { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_bin' })

    await queryInterface.addIndex('live_participants', ['live_session_id'], {
      name: 'idx_live_participants_session_id',
    })
    await queryInterface.addIndex('live_participants', ['status'], {
      name: 'idx_live_participants_status',
    })
    await queryInterface.addIndex('live_participants', ['presentation_status'], {
      name: 'idx_live_participants_presentation_status',
    })
    await queryInterface.addConstraint('live_participants', {
      fields: ['live_session_id', 'user_id'],
      type: 'unique',
      name: 'uq_live_participants_session_user',
    })
    await queryInterface.addConstraint('live_participants', {
      fields: ['live_session_id', 'livekit_identity'],
      type: 'unique',
      name: 'uq_live_participants_session_identity',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_participants')
  },
}
