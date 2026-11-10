<script setup lang="ts">
import { toApiError } from '~/utils/api-error'

const auth = useAuthStore()
const toast = useToast()
const sending = ref(false)
const sent = ref(false)

const visible = computed(() => auth.isAuthenticated && !auth.isVerified)

async function resend() {
  sending.value = true
  try {
    await auth.resendVerification()
    sent.value = true
    toast.success('Verification e-mail sent. Check your inbox.')
  } catch (error) {
    toast.error(toApiError(error).summary)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div
    v-if="visible"
    class="flex flex-wrap items-center justify-between gap-3 border-b border-focus/30 bg-focus/10 px-4 py-2.5 text-sm sm:px-6"
    role="status"
  >
    <p class="flex items-center gap-2">
      <AppIcon name="mail" :size="16" class="text-focus" />
      Please confirm your e-mail address <span class="font-semibold">{{ auth.user?.email }}</span
      >.
    </p>
    <AppButton size="sm" variant="secondary" :loading="sending" :disabled="sent" @click="resend">
      {{ sent ? 'E-mail sent' : 'Resend e-mail' }}
    </AppButton>
  </div>
</template>
