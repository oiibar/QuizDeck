<script setup lang="ts">
import type { IconName } from '~/utils/icons'

withDefaults(defineProps<{ icon?: IconName; title: string; description?: string }>(), {
  icon: 'layers',
  description: undefined,
})
</script>

<template>
  <div class="card flex flex-col items-center gap-3 px-6 py-12 text-center">
    <div
      class="flex h-14 w-14 items-center justify-center rounded-full bg-surface-sunken text-accent"
    >
      <AppIcon :name="icon" :size="28" />
    </div>
    <h2 class="text-lg font-semibold">{{ title }}</h2>
    <p v-if="description" class="max-w-sm text-sm text-muted">{{ description }}</p>
    <div v-if="$slots.default" class="mt-2 flex flex-wrap justify-center gap-2">
      <slot />
    </div>
  </div>
</template>
