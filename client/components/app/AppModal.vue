<script setup lang="ts">
/**
 * Accessible modal dialog: role="dialog", labelled title, Escape to close,
 * focus moved inside on open, trapped while open, restored on close.
 */
const open = defineModel<boolean>('open', { required: true })
defineProps<{ title: string; description?: string }>()

const panel = ref<HTMLElement | null>(null)
const titleId = useId()
const descriptionId = useId()
let previouslyFocused: HTMLElement | null = null

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

const close = () => (open.value = false)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const nodes = [...panel.value.querySelectorAll<HTMLElement>(FOCUSABLE)]
  if (nodes.length === 0) return
  const first = nodes[0]!
  const last = nodes[nodes.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(open, async (isOpen) => {
  if (import.meta.server) return
  if (isOpen) {
    previouslyFocused = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    await nextTick()
    const target =
      panel.value?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel.value?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus()
  } else {
    document.body.style.overflow = ''
    previouslyFocused?.focus()
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      @keydown="onKeydown"
    >
      <div class="absolute inset-0 animate-fade-in bg-black/60" aria-hidden="true" @click="close" />
      <div
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="description ? descriptionId : undefined"
        class="card relative w-full max-w-md animate-slide-up p-6"
      >
        <h2 :id="titleId" class="text-lg font-bold">{{ title }}</h2>
        <p v-if="description" :id="descriptionId" class="mt-1 text-sm text-muted">
          {{ description }}
        </p>
        <div class="mt-5">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
