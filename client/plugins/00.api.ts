import type { NitroFetchOptions } from 'nitropack'
import { ApiError, toApiError } from '~/utils/api-error'
import { mergeSetCookies } from '~/utils/cookies'

export type ApiOptions = NitroFetchOptions<string> & {
  /** Do not attempt a silent token refresh on 401 (used by the auth endpoints themselves). */
  skipRefresh?: boolean
}

export type ApiClient = <T>(path: string, options?: ApiOptions) => Promise<T>

const REQUEST_TIMEOUT_MS = 10_000

/**
 * The only way the app talks to the API.
 *
 * - Browser: same-origin requests to /api/v1 (proxied by the Nuxt server or
 *   Caddy), so HttpOnly cookies flow without CORS.
 * - SSR: direct requests to the internal API URL, forwarding the visitor's
 *   cookies and IP.
 * - On 401 it performs one silent refresh (de-duplicated across concurrent
 *   requests) and retries. During SSR the rotated cookies are written to the
 *   page response so the browser receives them.
 */
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const event = import.meta.server ? useRequestEvent() : undefined

  let ssrCookie = import.meta.server ? (useRequestHeaders(['cookie']).cookie ?? '') : ''
  const ssrForwardedFor = import.meta.server
    ? ssrClientIp(event, Boolean(config.trustProxy))
    : undefined

  const raw = $fetch.create({
    baseURL: import.meta.server ? `${config.apiInternalUrl}/api/v1` : '/api/v1',
    credentials: 'include',
    retry: 0,
    timeout: REQUEST_TIMEOUT_MS,
    onRequest({ options }) {
      if (!import.meta.server) return
      const headers = new Headers(options.headers as HeadersInit | undefined)
      if (ssrCookie) headers.set('cookie', ssrCookie)
      if (ssrForwardedFor) headers.set('x-forwarded-for', ssrForwardedFor)
      headers.set('origin', config.public.siteUrl)
      options.headers = headers
    },
  })

  let refreshing: Promise<boolean> | null = null

  const refresh = (): Promise<boolean> => {
    refreshing ??= (async () => {
      try {
        if (import.meta.server && event) {
          const res = await raw.raw('/auth/refresh', { method: 'POST' })
          const setCookies = res.headers.getSetCookie()
          for (const cookie of setCookies) event.node.res.appendHeader('set-cookie', cookie)
          ssrCookie = mergeSetCookies(ssrCookie, setCookies)
        } else {
          await raw('/auth/refresh', { method: 'POST' })
        }
        return true
      } catch {
        return false
      } finally {
        // Allow a new refresh cycle after this one settles.
        setTimeout(() => (refreshing = null), 0)
      }
    })()
    return refreshing
  }

  const api: ApiClient = async <T>(path: string, options: ApiOptions = {}) => {
    const { skipRefresh, ...fetchOptions } = options
    try {
      return (await raw(path, fetchOptions as NitroFetchOptions<string>)) as T
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.isUnauthorized && !skipRefresh && (await refresh())) {
        try {
          return (await raw(path, fetchOptions as NitroFetchOptions<string>)) as T
        } catch (retryError) {
          throw toApiError(retryError)
        }
      }
      throw apiError
    }
  }

  return { provide: { api } }
})

/** Mirrors server/utils/client-ip.ts for the SSR render context. */
function ssrClientIp(
  event: ReturnType<typeof useRequestEvent>,
  trustProxy: boolean,
): string | undefined {
  if (!event) return undefined
  const forwarded = event.node.req.headers['x-forwarded-for']
  if (trustProxy && typeof forwarded === 'string') return forwarded.split(',')[0]?.trim()
  return event.node.req.socket?.remoteAddress ?? undefined
}

export { ApiError }
