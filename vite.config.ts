import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite';

// Em produção o navegador chama "/api" no próprio domínio do front (ver src/lib/utils/restapi.ts), e o servidor
// Node repassa para o backend. Assim os cookies de login ficam no domínio do front, sem depender de cookie de
// terceiros. Na Vercel, o vercel.json faz o mesmo papel.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = (env.VITE_API_URL?.trim() || 'http://localhost:8080').replace(/\/+$/, '')

  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackStart(),
      viteReact(),
      nitro({ routeRules: { '/api/**': { proxy: `${apiUrl}/**` } } }),
    ],
  }
})
