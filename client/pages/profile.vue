<script setup lang="ts">
import { toApiError } from '~/utils/api-error'
import { formatDate } from '~/utils/format'
import { validatePassword, validateUsername } from '~/utils/validation'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Profile', robots: 'noindex' })

const auth = useAuthStore()
const toast = useToast()

// ---- Username ----
const username = ref(auth.user?.username ?? '')
const usernameError = ref<string>()
const savingUsername = ref(false)

async function saveUsername() {
  usernameError.value = validateUsername(username.value)
  if (usernameError.value) return
  savingUsername.value = true
  try {
    await auth.updateUsername(username.value.trim())
    toast.success('Username updated')
  } catch (error) {
    usernameError.value = toApiError(error).summary
  } finally {
    savingUsername.value = false
  }
}

// ---- Password ----
const pw = reactive({ current: '', next: '', confirm: '' })
const pwErrors = reactive<{ current?: string; next?: string; confirm?: string }>({})
const savingPassword = ref(false)

async function savePassword() {
  pwErrors.current = pw.current ? undefined : 'Current password is required'
  pwErrors.next = validatePassword(pw.next)
  pwErrors.confirm = pw.next === pw.confirm ? undefined : 'Passwords do not match'
  if (pwErrors.current || pwErrors.next || pwErrors.confirm) return
  savingPassword.value = true
  try {
    await auth.changePassword(pw.current, pw.next)
    Object.assign(pw, { current: '', next: '', confirm: '' })
    toast.success('Password changed. Other devices have been logged out.')
  } catch (error) {
    const apiError = toApiError(error)
    if (apiError.status === 401) pwErrors.current = 'Current password is incorrect'
    else toast.error(apiError.summary)
  } finally {
    savingPassword.value = false
  }
}

// ---- Sessions ----
const loggingOutAll = ref(false)
async function logoutEverywhere() {
  loggingOutAll.value = true
  try {
    await auth.logout(true)
    toast.success('Logged out on all devices')
    await navigateTo('/auth/login')
  } catch (error) {
    toast.error(toApiError(error).summary)
  } finally {
    loggingOutAll.value = false
  }
}

// ---- Delete account ----
const deleteOpen = ref(false)
const deletePassword = ref('')
const deleteError = ref<string>()
const deleting = ref(false)

async function deleteAccount() {
  if (!deletePassword.value) {
    deleteError.value = 'Enter your password to confirm'
    return
  }
  deleting.value = true
  try {
    await auth.deleteAccount(deletePassword.value)
    deleteOpen.value = false
    toast.info('Your account and all your decks have been deleted.')
    await navigateTo('/')
  } catch (error) {
    const apiError = toApiError(error)
    deleteError.value = apiError.status === 401 ? 'Password is incorrect' : apiError.summary
  } finally {
    deleting.value = false
  }
}

watch(deleteOpen, (open) => {
  if (!open) {
    deletePassword.value = ''
    deleteError.value = undefined
  }
})
</script>

<template>
  <div class="page max-w-2xl">
    <header v-if="auth.user" class="flex items-center gap-4">
      <UserAvatar :name="auth.user.username" size="lg" />
      <div>
        <h1 class="text-3xl font-extrabold">{{ auth.user.username }}</h1>
        <p class="text-sm text-muted">
          {{ auth.user.email }}
          <span v-if="auth.isVerified" class="ml-1 inline-flex items-center gap-1 text-success">
            <AppIcon name="check" :size="14" /> verified
          </span>
          · member since {{ formatDate(auth.user.createdAt) }}
        </p>
      </div>
    </header>

    <section class="card flex flex-col gap-4 p-6" aria-labelledby="username-heading">
      <h2 id="username-heading" class="text-lg font-bold">Username</h2>
      <form
        class="flex flex-col gap-4 sm:flex-row sm:items-start"
        novalidate
        @submit.prevent="saveUsername"
      >
        <div class="flex-1">
          <AppField
            v-model="username"
            label="Username"
            autocomplete="username"
            :maxlength="20"
            :error="usernameError"
          />
        </div>
        <AppButton
          type="submit"
          class="sm:mt-7"
          :loading="savingUsername"
          :disabled="username.trim() === auth.user?.username"
        >
          Save
        </AppButton>
      </form>
    </section>

    <section class="card flex flex-col gap-4 p-6" aria-labelledby="password-heading">
      <div>
        <h2 id="password-heading" class="text-lg font-bold">Change password</h2>
        <p class="text-sm text-muted">Changing your password logs you out on every other device.</p>
      </div>
      <form class="flex flex-col gap-4" novalidate @submit.prevent="savePassword">
        <AppField
          v-model="pw.current"
          label="Current password"
          type="password"
          autocomplete="current-password"
          :error="pwErrors.current"
        />
        <div class="flex flex-col gap-2">
          <AppField
            v-model="pw.next"
            label="New password"
            type="password"
            autocomplete="new-password"
            :error="pwErrors.next"
          />
          <PasswordStrength :password="pw.next" />
        </div>
        <AppField
          v-model="pw.confirm"
          label="Confirm new password"
          type="password"
          autocomplete="new-password"
          :error="pwErrors.confirm"
        />
        <AppButton type="submit" class="self-start" :loading="savingPassword"
          >Update password</AppButton
        >
      </form>
    </section>

    <section
      class="card flex flex-wrap items-center justify-between gap-4 p-6"
      aria-labelledby="sessions-heading"
    >
      <div>
        <h2 id="sessions-heading" class="text-lg font-bold">Sessions</h2>
        <p class="text-sm text-muted">Lost a device? Log out everywhere, including here.</p>
      </div>
      <AppButton
        variant="secondary"
        icon="logout"
        :loading="loggingOutAll"
        @click="logoutEverywhere"
      >
        Log out everywhere
      </AppButton>
    </section>

    <section
      class="card flex flex-col gap-4 border border-danger/40 p-6"
      aria-labelledby="danger-heading"
    >
      <div>
        <h2 id="danger-heading" class="text-lg font-bold text-danger">Delete account</h2>
        <p class="text-sm text-muted">
          Permanently deletes your account and every deck you own. This cannot be undone.
        </p>
      </div>
      <AppButton variant="danger" class="self-start" icon="trash" @click="deleteOpen = true"
        >Delete account</AppButton
      >
    </section>

    <ConfirmDialog
      v-model:open="deleteOpen"
      title="Delete your account?"
      description="All of your decks will be permanently deleted. Enter your password to confirm."
      confirm-label="Delete forever"
      danger
      :loading="deleting"
      @confirm="deleteAccount"
    >
      <AppField
        v-model="deletePassword"
        label="Password"
        type="password"
        autocomplete="current-password"
        :error="deleteError"
      />
    </ConfirmDialog>
  </div>
</template>
