import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { getMigrations } from 'better-auth/db/migration'

import { auth } from '../src/lib/auth'

const outputPath = resolve(process.cwd(), 'db', 'better-auth.sql')
const database = auth.options.database

try {
  const { compileMigrations } = await getMigrations(auth.options)
  const sql = await compileMigrations()

  mkdirSync(dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, `${sql.trimEnd()}\n`)

  console.log(`Wrote Better Auth migration to ${outputPath}`)
} finally {
  if (database && 'end' in database && typeof database.end === 'function') {
    await database.end()
  }
}
