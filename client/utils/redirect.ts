/**
 * Only allow redirects to local paths, never to another origin
 * (prevents open-redirect via ?redirect=https://evil.example or //evil.example).
 */
export function safeRedirect(value: unknown, fallback = '/library'): string {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  return value
}
