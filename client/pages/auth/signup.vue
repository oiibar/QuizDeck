<script setup lang="ts">
import { fieldErrors, toApiError } from '~/utils/api-error'
import { safeRedirect } from '~/utils/redirect'
import {
  AUTH_FIELD_PATTERNS,
  validateEmail,
  validatePassword,
  validateUsername,
} from '~/utils/validation'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Create an account' })

const auth = useAuthStore()
const toast = useToast()
const route = useRoute()

const form = reactive({ email: '', username: '', password: '', confirm: '' })
const errors = reactive<
  Partial<Record<'email' | 'username' | 'password' | 'confirm' | 'general', string>>
>({})
const loading = ref(false)

function validate() {
  errors.email = validateEmail(form.email)
  errors.username = validateUsername(form.username)
  errors.password = validatePassword(form.password)
  errors.confirm = form.password === form.confirm ? undefined : 'Passwords do not match'
  return !errors.email && !errors.username && !errors.password && !errors.confirm
}

async function submit() {
  errors.general = undefined
  if (!validate()) return
  loading.value = true
  try {
    await auth.signup(form.email.trim(), form.username.trim(), form.password)
    toast.success('Account created. We sent you an e-mail to confirm your address.')
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    const apiError = toApiError(error)
    if (apiError.status === 409) {
      errors.email = 'An account with this e-mail already exists'
    } else if (apiError.status === 400) {
      const { byField, general } = fieldErrors(apiError, AUTH_FIELD_PATTERNS)
      Object.assign(errors, byField)
      errors.general = general[0]
    } else {
      errors.general = apiError.summary
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="text-center">
      <h1 class="text-2xl font-bold">Create your account</h1>
      <p class="mt-1 text-sm text-muted">Free forever. No credit card.</p>
    </div>

    <p
      v-if="errors.general"
      class="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm"
      role="alert"
    >
      {{ errors.general }}
    </p>

    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <AppField
        v-model="form.email"
        label="E-mail"
        type="email"
        autocomplete="email"
        required
        :error="errors.email"
      />
      <AppField
        v-model="form.username"
        label="Username"
        autocomplete="username"
        required
        :maxlength="20"
        hint="3–20 characters: letters, numbers, . _ -"
        :error="errors.username"
      />
      <div class="flex flex-col gap-2">
        <AppField
          v-model="form.password"
          label="Password"
          type="password"
          autocomplete="new-password"
          required
          hint="At least 8 characters with a letter and a number"
          :error="errors.password"
        />
        <PasswordStrength :password="form.password" />
      </div>
      <AppField
        v-model="form.confirm"
        label="Confirm password"
        type="password"
        autocomplete="new-password"
        required
        :error="errors.confirm"
      />
      <AppButton type="submit" size="lg" block :loading="loading">Create account</AppButton>
    </form>

    <p class="text-center text-sm text-muted">
      Already have an account?
      <NuxtLink
        :to="{ path: '/auth/login', query: route.query }"
        class="font-semibold text-accent hover:underline"
      >
        Log in
      </NuxtLink>
    </p>
  </div>
</template>
