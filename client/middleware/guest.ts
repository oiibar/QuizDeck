/** Keeps logged-in users away from the login/signup pages. */
export default defineNuxtRouteMiddleware(() => {
  if (useAuthStore().isAuthenticated) return navigateTo('/library')
})
