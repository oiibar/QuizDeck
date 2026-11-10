import { defineStore } from 'pinia'
import type { AuthResponse, User } from '~/types/api'
import { toApiError } from '~/utils/api-error'

/**
 * Session state. The source of truth is the HttpOnly cookie pair held by the
 * browser; this store only mirrors "who is logged in" for rendering. The
 * server enforces every permission independently.
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const initialized = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const isVerified = computed(() => !!user.value?.emailVerifiedAt)

  // Captured at setup: calling composables after an await would lose the Nuxt context.
  const client = useApi()
  const api = () => client

  /** Resolve the current session once per app load (SSR, or client fallback). */
  async function init() {
    if (initialized.value) return
    try {
      user.value = await api()<User>('/users/me')
    } catch (error) {
      const apiError = toApiError(error)
      user.value = null
      // 401 just means "not logged in"; anything else is worth logging.
      if (!apiError.isUnauthorized) console.warn('[auth] session check failed:', apiError.message)
    } finally {
      initialized.value = true
    }
  }

  function markAnonymous() {
    user.value = null
    initialized.value = true
  }

  async function login(email: string, password: string) {
    const res = await api()<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
      skipRefresh: true,
    })
    user.value = res.user
  }

  async function signup(email: string, username: string, password: string) {
    const res = await api()<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: { email, username, password },
      skipRefresh: true,
    })
    user.value = res.user
  }

  async function logout(everywhere = false) {
    try {
      await api()(everywhere ? '/auth/logout-all' : '/auth/logout', {
        method: 'POST',
        skipRefresh: !everywhere,
      })
    } finally {
      user.value = null
    }
  }

  async function updateUsername(username: string) {
    user.value = await api()<User>('/users/me', { method: 'PATCH', body: { username } })
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    await api()('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } })
    // All sessions were revoked server-side; the current access token remains
    // valid until it expires, after which the user must log in again.
  }

  async function deleteAccount(password: string) {
    await api()('/users/me', { method: 'DELETE', body: { password } })
    user.value = null
  }

  async function resendVerification() {
    await api()('/auth/verify-email/resend', { method: 'POST' })
  }

  async function verifyEmail(token: string) {
    await api()('/auth/verify-email', { method: 'POST', body: { token }, skipRefresh: true })
    if (user.value) user.value = { ...user.value, emailVerifiedAt: new Date().toISOString() }
  }

  async function requestPasswordReset(email: string) {
    await api()('/auth/password/forgot', { method: 'POST', body: { email }, skipRefresh: true })
  }

  async function resetPassword(token: string, password: string) {
    await api()('/auth/password/reset', {
      method: 'POST',
      body: { token, password },
      skipRefresh: true,
    })
  }

  return {
    user,
    initialized,
    isAuthenticated,
    isVerified,
    init,
    markAnonymous,
    login,
    signup,
    logout,
    updateUsername,
    changePassword,
    deleteAccount,
    resendVerification,
    verifyEmail,
    requestPasswordReset,
    resetPassword,
  }
})
