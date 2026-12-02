import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'
import { Sequelize } from 'sequelize'

const require = createRequire(import.meta.url)
const migration = require('../../../migrations/20261130000100-add-course-to-live-sessions.cjs') as {
  up(queryInterface: ReturnType<Sequelize['getQueryInterface']>, sequelize: typeof Sequelize): Promise<void>
}

describe('Migration de rattachement des lives', () => {
  it.each(['utf8mb4_bin', 'utf8mb4_unicode_ci'])('reprend la collation %s du cours sans modifier les lignes existantes', async collation => {
    const connection = new Sequelize('test', 'test', '', { dialect: 'mysql', logging: false })
    // Intercepter les requêtes permet de vérifier le SQL MySQL généré sans base externe.
    const query = vi.spyOn(connection, 'query').mockResolvedValue([] as never)
      .mockResolvedValueOnce([{ Type: 'char(36)', Collation: collation }] as never)
    await migration.up(connection.getQueryInterface(), Sequelize)
    const statements = query.mock.calls.map(([sql]) => typeof sql === 'string' ? sql : sql.query)
    expect(statements[1]).toContain(`CHAR(36) CHARACTER SET utf8mb4 COLLATE ${collation}`)
    expect(statements[1]).toContain('REFERENCES `courses` (`id`)')
    expect(statements[1]).not.toContain('NOT NULL')
    expect(statements[2]).toContain('idx_live_sessions_course_id')
    expect(statements.some(sql => /\b(DROP|DELETE|UPDATE)\s+(TABLE|FROM|`live_sessions`)/i.test(sql))).toBe(false)
    await connection.close()
  })

  it('arrête la migration avant toute modification si le format UUID du parent est inattendu', async () => {
    const connection = new Sequelize('test', 'test', '', { dialect: 'mysql', logging: false })
    const query = vi.spyOn(connection, 'query').mockResolvedValueOnce([{ Type: 'int', Collation: null }] as never)
    await expect(migration.up(connection.getQueryInterface(), Sequelize)).rejects.toThrow('UUID CHAR(36)')
    expect(query).toHaveBeenCalledTimes(1)
    await connection.close()
  })
})
