'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
      await queryInterface.createTable('modules', {
      id: {type: Sequelize.UUID,allowNull: false,primaryKey: true,},
      title: {type: Sequelize.STRING(200),allowNull: false,},
      description: {type: Sequelize.TEXT,allowNull: true,},
      position: {type: Sequelize.INTEGER,allowNull: false,},
      course_id: {type: Sequelize.UUID,allowNull: false,references: {model: 'courses',key: 'id',},onUpdate: 'CASCADE',onDelete: 'RESTRICT',},
      created_at: {type: Sequelize.DATE,allowNull: false,defaultValue: Sequelize.NOW,},
      updated_at: {type: Sequelize.DATE,allowNull: false,defaultValue: Sequelize.NOW,},
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('modules');
  }
};
