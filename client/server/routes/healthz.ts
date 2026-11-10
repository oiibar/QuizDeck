/** Container liveness probe for the web server (does not depend on the API). */
export default defineEventHandler(() => ({ status: 'ok' }))
