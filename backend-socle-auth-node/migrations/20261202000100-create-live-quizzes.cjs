'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'live_quizzes',
      {
        id: {
          type: Sequelize.UUID,
          primaryKey: true,
          allowNull: false,
        },

        live_session_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'live_sessions',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        question: {
          type: Sequelize.TEXT,
          allowNull: false,
        },

        options: {
          type: Sequelize.JSON,
          allowNull: false,
        },

        
        correct_option_index: {
          type: Sequelize.TINYINT.UNSIGNED,
          allowNull: false,
        },

        duration_seconds: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 30,
        },

        status: {
          type: Sequelize.ENUM('active', 'closed'),
          allowNull: false,
          defaultValue: 'active',
        },

        started_at: {
          type: Sequelize.DATE(3),
          allowNull: false,
        },

        ends_at: {
          type: Sequelize.DATE(3),
          allowNull: false,
        },

        closed_at: {
          type: Sequelize.DATE(3),
          allowNull: true,
        },

        created_at: {
          type: Sequelize.DATE(3),
          allowNull: false,
        },

        updated_at: {
          type: Sequelize.DATE(3),
          allowNull: false,
        },
      },
      {
        engine: 'InnoDB',
        charset: 'utf8mb4',
        collate: 'utf8mb4_bin',
      },
    )

    await queryInterface.addIndex(
      'live_quizzes',
      ['live_session_id', 'status'],
      { name: 'idx_live_quizzes_session_status' },
    )
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_quizzes')
  },
}