<script setup lang="ts">
import { toApiError } from '~/utils/api-error'
import { validatePassword } from '~/utils/validation'

definePageMeta({ layout: 'auth' })
useSeoMeta({ title: 'Choose a new password', robots: 'noindex' })

const auth = useAuthStore()
const toast = useToast()
const route = useRoute()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const form = reactive({ password: '', confirm: '' })
const errors = reactive<{ password?: string; confirm?: string; general?: string }>({})
const loading = ref(false)

async function submit() {
  errors.password = validatePassword(form.password)
  errors.confirm = form.password === form.confirm ? undefined : 'Passwords do not match'
  errors.general = undefined
  if (errors.password || errors.confirm) return

  loading.value = true
  try {
    await auth.resetPassword(token.value, form.password)
    // Every session was revoked server-side; clear local state too.
    auth.user = null
    toast.success('Password updated. Log in with your new password.')
    await navigateTo('/auth/login')
  } catch (error) {
    errors.general = toApiError(error).summary
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="text-center">
      <h1 class="text-2xl font-bold">Choose a new password</h1>
      <p class="mt-1 text-sm text-muted">You will be logged out of all devices.</p>
    </div>

    <div v-if="!token" class="flex flex-col items-center gap-3 text-center" role="alert">
      <p>This reset link is incomplete. Request a new one.</p>
      <AppButton to="/auth/forgot-password" variant="secondary">Request a new link</AppButton>
    </div>

    <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <div
        v-if="errors.general"
        class="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm"
        role="alert"
      >
        {{ errors.general }}
        <NuxtLink to="/auth/forgot-password" class="ml-1 font-semibold text-accent underline"
          >Request a new link</NuxtLink
        >
      </div>
      <div class="flex flex-col gap-2">
        <AppField
          v-model="form.password"
          label="New password"
          type="password"
          autocomplete="new-password"
          required
          :error="errors.password"
        />
        <PasswordStrength :password="form.password" />
      </div>
      <AppField
        v-model="form.confirm"
        label="Confirm new password"
        type="password"
        autocomplete="new-password"
        required
        :error="errors.confirm"
      />
      <AppButton type="submit" size="lg" block :loading="loading">Update password</AppButton>
    </form>
  </div>
</template>
