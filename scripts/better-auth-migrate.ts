import { getMigrations } from 'better-auth/db/migration'

import { auth } from '../src/lib/auth'
const database = auth.options.database

try {
  const { runMigrations } = await getMigrations(auth.options)

  await runMigrations()

  console.log('Applied Better Auth migrations')
} finally {
  if (database && 'end' in database && typeof database.end === 'function') {
    await database.end()
  }
}
