/**
 * Same-origin proxy: browser -> Nuxt (/api/**) -> API. Keeps auth cookies
 * first-party and avoids CORS entirely. In production Caddy routes /api
 * straight to the API and this handler is not on the hot path.
 */
export default defineEventHandler((event) => {
  const { apiInternalUrl } = useRuntimeConfig(event)
  const target = new URL(event.path, apiInternalUrl).toString()
  const ip = getClientIp(event)

  return proxyRequest(event, target, {
    headers: {
      ...(ip ? { 'x-forwarded-for': ip } : {}),
      'x-forwarded-proto': getRequestProtocol(event),
      'x-forwarded-host': getRequestHost(event),
    },
  })
})
