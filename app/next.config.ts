import type { NextConfig } from 'next'

/** Cu cine are voie să vorbească pagina: doar cu serverul ei. Dacă un text rău intenționat ar ajunge să ruleze cod, tot nu ar avea unde trimite notițele. */
const csp = [
  "default-src 'self'",
  // Next pune scripturi în pagină, iar Excalidraw taie din fonturi doar literele folosite, cu un cod care cere eval.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' data: blob:",
  "object-src 'none'", "frame-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ')

const config: NextConfig = {
  devIndicators: false,
  // Pachetul instalabil are nevoie doar de ce folosește serverul, nu de node_modules întreg. Vezi `scripts/pachet.mjs`.
  ...(process.env.THINKFOLD_PACK && {
    output: 'standalone' as const, distDir: '.next-pachet',
  }),
  // Paginile care prezintă aplicația sunt în `site/`. Cine o are deja intră direct.
  redirects: async () => [{ source: '/', destination: '/acasa', permanent: false }],
  images: { unoptimized: true },
  // AGENTS.md e scris de mână; altfel `next dev` îl modifică la fiecare pornire.
  agentRules: false,
  poweredByHeader: false,
  experimental: { agentUpgrade: false, globalNotFound: true },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        // `next dev` are nevoie de WebSocket.
        ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : []),
      ],
    },
  ],
}
export default config
