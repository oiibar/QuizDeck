<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { IconName } from '~/utils/icons'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    variant?: Variant
    size?: Size
    to?: RouteLocationRaw
    type?: 'button' | 'submit' | 'reset'
    loading?: boolean
    disabled?: boolean
    icon?: IconName
    iconRight?: IconName
    block?: boolean
    /** Accessible name for icon-only buttons. */
    label?: string
  }>(),
  {
    variant: 'primary',
    size: 'md',
    to: undefined,
    type: 'button',
    loading: false,
    disabled: false,
    icon: undefined,
    iconRight: undefined,
    block: false,
    label: undefined,
  },
)

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary:
    'border border-surface-raised bg-surface text-white hover:border-accent/60 hover:bg-surface-raised',
  ghost: 'text-muted hover:bg-surface hover:text-white',
  danger: 'bg-danger-strong text-white hover:bg-danger',
}

const SIZES: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
}

const iconSize = computed(() => (props.size === 'lg' ? 20 : props.size === 'sm' ? 16 : 18))
const isDisabled = computed(() => props.disabled || props.loading)
const classes = computed(() => [
  'inline-flex select-none items-center justify-center rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
  VARIANTS[props.variant],
  SIZES[props.size],
  props.block ? 'w-full' : '',
  props.label && !props.iconRight && !useSlots().default ? 'aspect-square !px-0' : '',
])
</script>

<template>
  <NuxtLink v-if="to && !isDisabled" :to="to" :class="classes" :aria-label="label">
    <AppIcon v-if="icon" :name="icon" :size="iconSize" />
    <slot />
    <AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
  </NuxtLink>
  <button
    v-else
    :type="type"
    :class="classes"
    :disabled="isDisabled"
    :aria-busy="loading || undefined"
    :aria-label="label"
  >
    <span
      v-if="loading"
      class="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
      aria-hidden="true"
    />
    <AppIcon v-else-if="icon" :name="icon" :size="iconSize" />
    <slot />
    <AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
  </button>
</template>
