import type { H3Event } from 'h3'

/**
 * The visitor's IP as the API should see it (used for per-IP rate limiting).
 * Only trusts X-Forwarded-For when NUXT_TRUST_PROXY=true, i.e. when Caddy
 * (which overwrites the header with the real client address) is in front.
 */
export function getClientIp(event: H3Event): string | undefined {
  const { trustProxy } = useRuntimeConfig(event)
  return getRequestIP(event, { xForwardedFor: Boolean(trustProxy) }) ?? undefined
}
