'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('live_sessions', 'scheduled_end_at', {
      type: Sequelize.DATE, allowNull: true,
    })
    await queryInterface.addColumn('live_sessions', 'max_participants', {
      type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 30,
    })
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('live_sessions', 'max_participants')
    await queryInterface.removeColumn('live_sessions', 'scheduled_end_at')
  },
}
