import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite configuration for NEUROSPACE.
//
// FIXES applied to the original stub (`defineConfig({ plugins: [react()] })`):
// 1. `envDir` is pinned to the project root so a `.env.local` in the repo root is
//    always picked up regardless of where the dev server is launched from.
// 2. `server.host`/`preview.host` bind to 0.0.0.0 so the app is reachable from a
//    container, VM or remote preview proxy (127.0.0.1-only was the previous
//    implicit default and broke remote previews).
// 3. `server.allowedHosts` matters because Vite 6 rejects unknown Host headers
//    (DNS-rebinding protection) with HTTP 403 "Blocked request". A container or
//    remote preview proxy is exactly such an unknown host, so the common hosting
//    suffixes are allowed by default and VITE_ALLOWED_HOSTS can add more
//    (comma-separated). Production builds are static, so this only affects `dev`.
// 4. Manual vendor chunking keeps the initial landing payload small: three.js is
//    by far the largest dependency and must not block first paint of the shell.
// 5. `define` exposes the build timestamp used by the in-app "demo build" badge.
export default defineConfig(({ mode }) => {
  const allowedHosts = (process.env.VITE_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)

  // Leading-dot entries match every subdomain. `localhost` covers local runs.
  const devAllowedHosts =
    allowedHosts.length > 0
      ? allowedHosts
      : ['.e2b.app', '.localhost', 'localhost', '127.0.0.1', '0.0.0.0']

  return {
    plugins: [react()],
    envDir: '.',
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: false,
      allowedHosts: devAllowedHosts,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
    },
    define: {
      __BUILD_MODE__: JSON.stringify(mode),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    build: {
      target: 'es2022',
      sourcemap: mode !== 'production',
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/three')) return 'three'
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'firebase'
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
              return 'react'
            }
            return undefined
          },
        },
      },
    },
  }
})
