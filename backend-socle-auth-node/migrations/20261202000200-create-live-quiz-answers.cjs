'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'live_quiz_answers',
      {
        id: {
          type: Sequelize.UUID,
          primaryKey: true,
          allowNull: false,
        },

        quiz_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'live_quizzes',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        participant_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'live_participants',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        
        option_index: {
          type: Sequelize.TINYINT.UNSIGNED,
          allowNull: false,
        },

        
        is_correct: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
        },

        answered_at: {
          type: Sequelize.DATE(3),
          allowNull: false,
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

    
    await queryInterface.addConstraint('live_quiz_answers', {
      fields: ['quiz_id', 'participant_id'],
      type: 'unique',
      name: 'uq_live_quiz_answers_quiz_participant',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_quiz_answers')
  },
}