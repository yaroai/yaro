import { defineNitroConfig } from 'nitro/config'

export default defineNitroConfig({
  preset: 'node_server',
  serverDir: 'server',
  publicAssets: [
    {
      baseURL: '/',
      dir: 'dist',
      maxAge: 60 * 60 * 24 * 365,
    },
  ],
})
