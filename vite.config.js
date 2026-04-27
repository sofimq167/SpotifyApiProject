import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/spotify': {
          target: 'https://api.spotify.com/v1',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/spotify/, ''),
        },
        '/spotify-image': {
          target: 'https://i.scdn.co',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/spotify-image/, ''),
        },
      },
    },
  }
})