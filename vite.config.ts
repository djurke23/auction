import type { Server } from 'node:http'
import { defineConfig } from 'vite'
import { attach } from './server/socket'
export default defineConfig({
  plugins: [
    {
      name: 'auction-rooms',
      configureServer({ httpServer }) {
        if (httpServer) attach(httpServer as Server)
      },
      configurePreviewServer({ httpServer }) {
        attach(httpServer as Server)
      },
    },
  ],
})
