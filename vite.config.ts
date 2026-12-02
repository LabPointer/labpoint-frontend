import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite';

// Em produção o navegador chama "/api" no próprio domínio do front (ver src/lib/utils/restapi.ts), e o servidor
// Node repassa para o backend. Assim os cookies de login ficam no domínio do front, sem depender de cookie de
// terceiros. Na Vercel, o vercel.json faz o mesmo papel.
const apiUrl = (process.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '')

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    nitro({ routeRules: { '/api/**': { proxy: `${apiUrl}/**` } } }),
  ],
})

export default config
