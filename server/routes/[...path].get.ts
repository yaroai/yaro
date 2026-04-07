import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  defineEventHandler,
  getRequestURL,
  setResponseHeader,
  setResponseStatus,
} from 'h3'

const clientIndexPath = join(process.cwd(), 'dist', 'index.html')

export default defineEventHandler(async (event) => {
  const pathname = getRequestURL(event).pathname

  if (extname(pathname)) {
    setResponseStatus(event, 404)
    return 'Not found'
  }

  try {
    const html = await readFile(clientIndexPath, 'utf8')
    setResponseHeader(event, 'content-type', 'text/html; charset=utf-8')
    return html
  } catch {
    setResponseStatus(event, 503)
    return 'Client bundle is missing. Run `bun run build` first.'
  }
})
