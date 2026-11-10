<script setup lang="ts">
import type { IconName } from '~/utils/icons'

const { toasts, dismiss } = useToast()

const STYLES: Record<string, { icon: IconName; classes: string }> = {
  success: { icon: 'check', classes: 'border-success/50 text-success' },
  error: { icon: 'alert', classes: 'border-danger/60 text-danger' },
  info: { icon: 'info', classes: 'border-accent/50 text-accent' },
}
</script>

<template>
  <!-- Polite live region: screen readers announce toasts without stealing focus. -->
  <div
    class="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6"
    aria-live="polite"
    aria-atomic="false"
  >
    <TransitionGroup
      enter-from-class="opacity-0 translate-y-2"
      enter-active-class="transition duration-200"
      leave-to-class="opacity-0"
      leave-active-class="transition duration-150"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :role="toast.kind === 'error' ? 'alert' : 'status'"
        class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-surface-sunken px-4 py-3 shadow-card"
        :class="STYLES[toast.kind]!.classes"
      >
        <AppIcon :name="STYLES[toast.kind]!.icon" :size="18" class="mt-0.5" />
        <p class="flex-1 text-sm text-white">{{ toast.message }}</p>
        <button
          type="button"
          class="rounded text-muted hover:text-white"
          aria-label="Dismiss notification"
          @click="dismiss(toast.id)"
        >
          <AppIcon name="x" :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
