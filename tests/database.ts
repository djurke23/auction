import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import type { DB, SQL } from '../server/database'

export function memory() {
  const sql = new DatabaseSync(':memory:')
  const root = new URL('../cloud/drizzle/', import.meta.url)
  for (const file of readdirSync(root)
    .filter((f) => f.endsWith('.sql'))
    .sort())
    sql.exec(readFileSync(new URL(file, root), 'utf8'))
  const db: DB = {
    prepare(query) {
      const stmt = sql.prepare(query)
      let params: (number | string)[] = []
      return {
        bind(...args) {
          params = args
          return this
        },
        async first<T>() {
          return (stmt.get(...params) as T) ?? null
        },
        async all<T>() {
          return { results: stmt.all(...params) as T[] }
        },
        execute() {
          return { meta: { changes: Number(stmt.run(...params).changes) } }
        },
        async run() {
          return this.execute()
        },
      } as SQL & { execute(): { meta: { changes: number } } }
    },
    async batch(stmts) {
      sql.exec('BEGIN')
      try {
        const results = stmts.map((s) => (s as SQL & { execute(): { meta: { changes: number } } }).execute())
        sql.exec('COMMIT')
        return results
      } catch (e) {
        sql.exec('ROLLBACK')
        throw e
      }
    },
  }
  return { db, sql }
}
