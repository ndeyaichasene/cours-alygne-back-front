'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lesson_progress', {
      id: {
        type: Sequelize.UUID, 
        allowNull: false, 
        primaryKey: true 
      },

      enrollment_id: {
        type: Sequelize.UUID, 
        allowNull: false,
        references: { 
          model: 'enrollments', 
          key: 'id' 
        },
        onUpdate: 'CASCADE', 
        onDelete: 'CASCADE',
      },

      lesson_id: {
        type: Sequelize.UUID, 
        allowNull: false,
        references: { 
          model: 'lessons', 
          key: 'id' 
        },
        onUpdate: 'CASCADE', 
        onDelete: 'CASCADE',
      },

      completed: { 
        type: Sequelize.BOOLEAN, 
        allowNull: false, 
        defaultValue: false 
      },

      completed_at: { 
        type: Sequelize.DATE, 
        allowNull: true 
      },

      created_at: { 
        type: Sequelize.DATE, 
        allowNull: false, 
        defaultValue: Sequelize.NOW 
      },

      updated_at: { 
        type: Sequelize.DATE, 
        allowNull: false, 
        defaultValue: Sequelize.NOW 
      },
      
    })
    await queryInterface.addConstraint('lesson_progress', {
      fields: ['enrollment_id', 'lesson_id'], type: 'unique',
      name: 'lesson_progress_enrollment_lesson_unique',
    })
  },
  async down(queryInterface) {
    await queryInterface.dropTable('lesson_progress')
  },
}