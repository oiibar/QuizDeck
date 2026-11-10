/**
 * Applies Set-Cookie headers to a Cookie request header. Used during SSR
 * after a token refresh, so the retried upstream request carries the new
 * cookies. Cookies cleared by the server (Max-Age=0 / past Expires) are removed.
 */
export function mergeSetCookies(cookieHeader: string, setCookies: string[]): string {
  const jar = new Map<string, string>()
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name) jar.set(name, rest.join('='))
  }

  for (const header of setCookies) {
    const [pair, ...attributes] = header.split(';')
    const [name, ...rest] = (pair ?? '').trim().split('=')
    if (!name) continue
    const attrs = attributes.map((a) => a.trim().toLowerCase())
    const expired =
      attrs.includes('max-age=0') ||
      attrs.some((a) => a.startsWith('expires=') && Date.parse(a.slice(8)) < Date.now())
    if (expired) jar.delete(name)
    else jar.set(name, rest.join('='))
  }

  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
}
