interface PublicDeckPage {
  items: Array<{ id: string; updatedAt: string }>
  totalPages: number
}

const STATIC_PATHS = ['/', '/explore', '/auth/login', '/auth/signup']
const MAX_DECKS = 1000

const escapeXml = (s: string) =>
  s.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  )

/** Public pages plus up to 1,000 public decks. Cached for an hour. */
export default defineCachedEventHandler(
  async (event) => {
    const config = useRuntimeConfig(event)
    const site = config.public.siteUrl.replace(/\/+$/, '')

    const decks: PublicDeckPage['items'] = []
    try {
      for (let page = 1; decks.length < MAX_DECKS; page++) {
        const res = await $fetch<PublicDeckPage>(`${config.apiInternalUrl}/api/v1/decks/public`, {
          query: { page, limit: 50, sort: 'updatedAt' },
          timeout: 5000,
        })
        decks.push(...res.items)
        if (page >= res.totalPages) break
      }
    } catch {
      // API unavailable: still serve the static part of the sitemap.
    }

    const urls = [
      ...STATIC_PATHS.map((path) => `<url><loc>${escapeXml(site + path)}</loc></url>`),
      ...decks.map(
        (d) =>
          `<url><loc>${escapeXml(`${site}/decks/${d.id}`)}</loc><lastmod>${escapeXml(d.updatedAt)}</lastmod></url>`,
      ),
    ]

    setHeader(event, 'content-type', 'application/xml; charset=utf-8')
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`
  },
  { maxAge: 60 * 60, name: 'sitemap' },
)
