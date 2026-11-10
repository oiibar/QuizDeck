<script setup lang="ts">
import { passwordStrength } from '~/utils/validation'

const props = defineProps<{ password: string }>()

const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const COLORS = ['bg-danger', 'bg-danger', 'bg-focus', 'bg-success', 'bg-success']

const score = computed(() => passwordStrength(props.password))
</script>

<template>
  <div v-if="password" class="flex items-center gap-2" aria-live="polite">
    <div class="flex flex-1 gap-1" aria-hidden="true">
      <span
        v-for="n in 4"
        :key="n"
        class="h-1.5 flex-1 rounded-full transition-colors"
        :class="n <= score ? COLORS[score] : 'bg-surface-sunken'"
      />
    </div>
    <span class="w-16 text-right text-xs text-muted">{{ LABELS[score] }}</span>
  </div>
</template>
