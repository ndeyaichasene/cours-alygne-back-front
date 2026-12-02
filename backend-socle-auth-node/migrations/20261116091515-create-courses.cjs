'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courses', {
      id: {type: Sequelize.UUID,allowNull: false,primaryKey: true,},
      title: {type: Sequelize.STRING(200),allowNull: false,},
      description: {type: Sequelize.TEXT,allowNull: true,},
      teacher_id: {type: Sequelize.UUID,allowNull: false,references: {model: 'users',key: 'id',},onUpdate: 'CASCADE',onDelete: 'RESTRICT',},
      status: {type: Sequelize.ENUM('BROUILLON', 'PUBLIE', 'ARCHIVE'),allowNull: false,defaultValue: 'BROUILLON',},
      created_at: {type: Sequelize.DATE,allowNull: false,defaultValue: Sequelize.NOW,},
      updated_at: {type: Sequelize.DATE,allowNull: false,defaultValue: Sequelize.NOW,},
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('courses');
  },
};