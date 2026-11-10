<script setup lang="ts">
import { toApiError } from '~/utils/api-error'
import { validateEmail } from '~/utils/validation'

definePageMeta({ layout: 'auth' })
useSeoMeta({ title: 'Reset your password' })

const auth = useAuthStore()
const email = ref('')
const error = ref<string>()
const loading = ref(false)
const sent = ref(false)

async function submit() {
  error.value = validateEmail(email.value)
  if (error.value) return
  loading.value = true
  try {
    await auth.requestPasswordReset(email.value.trim())
    sent.value = true
  } catch (err) {
    error.value = toApiError(err).summary
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="text-center">
      <h1 class="text-2xl font-bold">Reset your password</h1>
      <p class="mt-1 text-sm text-muted">We will e-mail you a link to choose a new one.</p>
    </div>

    <div v-if="sent" class="flex flex-col items-center gap-3 text-center" role="status">
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success"
      >
        <AppIcon name="mail" :size="24" />
      </div>
      <p>
        If an account exists for <strong>{{ email }}</strong
        >, a reset link is on its way. The link expires in one hour.
      </p>
      <AppButton to="/auth/login" variant="secondary">Back to log in</AppButton>
    </div>

    <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <AppField
        v-model="email"
        label="E-mail"
        type="email"
        autocomplete="email"
        required
        :error="error"
      />
      <AppButton type="submit" size="lg" block :loading="loading">Send reset link</AppButton>
      <NuxtLink
        to="/auth/login"
        class="text-center text-sm font-medium text-accent hover:underline"
      >
        Back to log in
      </NuxtLink>
    </form>
  </div>
</template>
