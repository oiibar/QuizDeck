<script setup lang="ts">
import { toApiError } from '~/utils/api-error'
import { safeRedirect } from '~/utils/redirect'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Log in' })

const auth = useAuthStore()
const toast = useToast()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const errors = reactive<{ email?: string; password?: string; general?: string }>({})
const loading = ref(false)

function validate() {
  errors.email = /^\S+@\S+\.\S+$/.test(form.email.trim())
    ? undefined
    : 'Enter a valid e-mail address'
  errors.password = form.password ? undefined : 'Password is required'
  return !errors.email && !errors.password
}

async function submit() {
  errors.general = undefined
  if (!validate()) return
  loading.value = true
  try {
    await auth.login(form.email.trim(), form.password)
    toast.success(`Welcome back, ${auth.user?.username}!`)
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    const apiError = toApiError(error)
    errors.general = apiError.status === 401 ? 'E-mail or password is incorrect.' : apiError.summary
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="text-center">
      <h1 class="text-2xl font-bold">Welcome back</h1>
      <p class="mt-1 text-sm text-muted">Log in to continue studying.</p>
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
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="current-password"
        required
        :error="errors.password"
      />
      <div class="-mt-1 text-right">
        <NuxtLink
          to="/auth/forgot-password"
          class="text-sm font-medium text-accent hover:underline"
        >
          Forgot password?
        </NuxtLink>
      </div>
      <AppButton type="submit" size="lg" block :loading="loading">Log in</AppButton>
    </form>

    <p class="text-center text-sm text-muted">
      New to QuizDeck?
      <NuxtLink
        :to="{ path: '/auth/signup', query: route.query }"
        class="font-semibold text-accent hover:underline"
      >
        Create an account
      </NuxtLink>
    </p>
  </div>
</template>
