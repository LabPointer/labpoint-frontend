import tailwindcss from '@tailwindcss/vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv } from 'vite'

// No desenvolvimento e na produção, o navegador chama "/api" no domínio do front para manter os cookies same-origin.
// Em dev o proxy do Vite e em produção/Docker a rota /api/$ encaminham as chamadas ao backend em runtime.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = (env.VITE_API_URL?.trim() || 'http://localhost:8080/api').replace(/\/+$/, '')
  const apiTarget = apiUrl.replace(/\/api\/?$/, '')

  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackStart(),
      viteReact(),
      nitro(),
    ],
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
