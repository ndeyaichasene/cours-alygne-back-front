'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    // Une clé étrangère UUID doit reprendre la collation réelle du parent.
    // Les anciennes séances restent conservées sans cours (course_id = NULL).
    const [idColumn] = await queryInterface.sequelize.query(
      "SHOW FULL COLUMNS FROM `courses` LIKE 'id'",
      { type: Sequelize.QueryTypes.SELECT },
    )
    const collation = idColumn?.Collation
    if (!/^char\(36\)$/i.test(idColumn?.Type || '') || !/^[a-z0-9_]+$/i.test(collation || '')) {
      throw new Error('courses.id doit être un UUID CHAR(36) avec une collation textuelle.')
    }
    const charset = collation.split('_')[0]
    await queryInterface.addColumn('live_sessions', 'course_id', {
      type: `CHAR(36) CHARACTER SET ${charset} COLLATE ${collation}`,
      allowNull: true,
      references: { model: 'courses', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    })
    await queryInterface.addIndex('live_sessions', ['course_id'], {
      name: 'idx_live_sessions_course_id',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('live_sessions', 'course_id')
  },
}
