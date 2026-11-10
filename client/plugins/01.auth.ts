/** Resolve the session before the first render so SSR output matches the user. */
export default defineNuxtPlugin(async () => {
  const auth = useAuthStore()

  // Anonymous visitor (no auth cookies at all): skip the API round-trips.
  // Cookies are HttpOnly, so this check is only possible on the server.
  if (import.meta.server) {
    const cookie = useRequestHeaders(['cookie']).cookie ?? ''
    if (!/(?:^|;\s*)qd_(?:access|refresh)=/.test(cookie)) {
      auth.markAnonymous()
      return
    }
  }

  await auth.init()
})
