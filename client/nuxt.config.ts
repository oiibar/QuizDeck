// https://nuxt.com/docs/api/configuration/nuxt-config

/**
 * Content Security Policy for the web client.
 * Nuxt injects a small inline bootstrap script for hydration, so
 * script-src needs 'unsafe-inline' unless nonces are introduced (see
 * docs/security.md, "Known limitations"). Every other directive is strict.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const securityHeaders = {
  'Content-Security-Policy': csp,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: true,
  devtools: { enabled: false },

  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss', '@nuxt/eslint', '@nuxt/test-utils/module'],

  // Components are named by file name only (components/app/AppButton.vue -> <AppButton>).
  components: [{ path: '~/components', pathPrefix: false }],

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    /** Where the Nuxt server reaches the API (SSR + /api proxy). Override with NUXT_API_INTERNAL_URL. */
    apiInternalUrl: 'http://localhost:4000',
    /** Set true when the web server sits behind a trusted reverse proxy (Caddy). NUXT_TRUST_PROXY. */
    trustProxy: false,
    public: {
      /** Canonical public URL, used for SEO tags and the sitemap. NUXT_PUBLIC_SITE_URL. */
      siteUrl: 'http://localhost:3000',
      appVersion: process.env.APP_VERSION ?? 'dev',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      titleTemplate: '%s · QuizDeck',
      meta: [
        { name: 'theme-color', content: '#0A092D' },
        { name: 'color-scheme', content: 'dark' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate icon', href: '/favicon.ico' },
      ],
    },
  },

  routeRules: {
    '/**': { headers: securityHeaders },
    // Legacy route from the first version of the app.
    '/public': { redirect: { to: '/explore', statusCode: 301 } },
    // Long-lived caching for fingerprinted build assets.
    '/_nuxt/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  },

  nitro: {
    compressPublicAssets: true,
  },

  typescript: {
    strict: true,
    // Type checking runs as a dedicated CI step (npm run typecheck), not during dev/build.
    typeCheck: false,
  },

  tailwindcss: {
    cssPath: false,
    viewer: false,
  },

  eslint: {
    config: { stylistic: false },
  },
})
