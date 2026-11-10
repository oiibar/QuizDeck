<script setup lang="ts">
const props = withDefaults(defineProps<{ name: string; size?: 'sm' | 'md' | 'lg' }>(), {
  size: 'md',
})

const PALETTE = ['bg-primary', 'bg-[#7C3AED]', 'bg-[#0E7490]', 'bg-[#B45309]', 'bg-[#BE185D]']
const SIZES = { sm: 'h-6 w-6 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-14 w-14 text-xl' }

/** Stable colour per name, so the same user always looks the same. */
const color = computed(() => {
  let hash = 0
  for (const ch of props.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[hash % PALETTE.length]
})
const initial = computed(() => props.name.charAt(0).toUpperCase() || '?')
</script>

<template>
  <span
    class="inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold text-white"
    :class="[color, SIZES[size]]"
    aria-hidden="true"
  >
    {{ initial }}
  </span>
</template>
