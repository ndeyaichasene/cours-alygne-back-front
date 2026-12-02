'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_sessions', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      title: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      slug: {
        type: Sequelize.STRING(120),
        allowNull: false,
        unique: true,
      },
      access_mode: {
        type: Sequelize.ENUM('enrolled_only', 'public_direct', 'public_waiting_room'),
        allowNull: false,
        defaultValue: 'enrolled_only',
      },
      status: {
        type: Sequelize.ENUM('scheduled', 'live', 'ended'),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      livekit_room_name: {
        type: Sequelize.STRING(160),
        allowNull: false,
        unique: true,
      },
      scheduled_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      ended_at: {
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

    await queryInterface.addIndex('live_sessions', ['teacher_id'], {
      name: 'idx_live_sessions_teacher_id',
    })
    await queryInterface.addIndex('live_sessions', ['status'], {
      name: 'idx_live_sessions_status',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_sessions')
  },
}
