'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'category', {
      type: Sequelize.ENUM('dev', 'data', 'other'),
      allowNull: false,
      defaultValue: 'other',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('courses', 'category');
  },
};
