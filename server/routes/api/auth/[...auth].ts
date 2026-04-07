import { defineEventHandler } from 'h3'
import { auth } from '../../../../src/lib/auth.ts'

export default defineEventHandler((event) => {
  return auth.handler(event.req)
})
