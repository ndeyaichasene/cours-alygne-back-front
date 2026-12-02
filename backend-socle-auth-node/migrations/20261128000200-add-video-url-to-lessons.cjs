'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('lessons', 'video_url', {
      type: Sequelize.STRING(500),
      allowNull: true,
      after: 'content',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('lessons', 'video_url')
  },
}
