<script setup lang="ts">
import { toApiError } from '~/utils/api-error'

definePageMeta({ layout: 'auth' })
useSeoMeta({ title: 'Verify your e-mail', robots: 'noindex' })

const auth = useAuthStore()
const route = useRoute()
const token = typeof route.query.token === 'string' ? route.query.token : ''

type State = 'pending' | 'success' | 'error'
const state = ref<State>(token ? 'pending' : 'error')
const message = ref(token ? '' : 'This verification link is incomplete.')

// Runs in the browser only: the token is single-use and must not be
// consumed by link-preview bots that fetch the page without executing JS.
onMounted(async () => {
  if (!token) return
  try {
    await auth.verifyEmail(token)
    state.value = 'success'
  } catch (error) {
    state.value = 'error'
    message.value = toApiError(error).summary
  }
})
</script>

<template>
  <div class="flex flex-col items-center gap-4 text-center" role="status" aria-live="polite">
    <template v-if="state === 'pending'">
      <span
        class="h-10 w-10 animate-spin rounded-full border-4 border-accent border-r-transparent"
        aria-hidden="true"
      />
      <h1 class="text-xl font-bold">Verifying your e-mail…</h1>
    </template>
    <template v-else-if="state === 'success'">
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success"
      >
        <AppIcon name="check" :size="24" />
      </div>
      <h1 class="text-xl font-bold">E-mail verified</h1>
      <p class="text-muted">Thanks for confirming your address.</p>
      <AppButton :to="auth.isAuthenticated ? '/library' : '/auth/login'">
        {{ auth.isAuthenticated ? 'Go to your library' : 'Log in' }}
      </AppButton>
    </template>
    <template v-else>
      <div class="flex h-12 w-12 items-center justify-center rounded-full bg-danger/15 text-danger">
        <AppIcon name="alert" :size="24" />
      </div>
      <h1 class="text-xl font-bold">Verification failed</h1>
      <p class="text-muted">{{ message }}</p>
      <p class="text-sm text-muted">
        Log in and use “Resend e-mail” in the banner to get a fresh link.
      </p>
      <AppButton :to="auth.isAuthenticated ? '/library' : '/auth/login'" variant="secondary"
        >Continue</AppButton
      >
    </template>
  </div>
</template>
