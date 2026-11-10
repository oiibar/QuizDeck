/** robots.txt with an absolute sitemap URL derived from the configured site URL. */
export default defineEventHandler((event) => {
  const site = useRuntimeConfig(event).public.siteUrl.replace(/\/+$/, '')
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /library',
    'Disallow: /profile',
    'Disallow: /decks/new',
    '',
    `Sitemap: ${site}/sitemap.xml`,
    '',
  ].join('\n')
})
