<script setup lang="ts">
const props = defineProps<{ page: number; totalPages: number }>()
const emit = defineEmits<{ change: [page: number] }>()

const go = (page: number) => {
  if (page >= 1 && page <= props.totalPages && page !== props.page) emit('change', page)
}
</script>

<template>
  <nav v-if="totalPages > 1" aria-label="Pagination" class="flex items-center justify-center gap-3">
    <AppButton
      variant="secondary"
      size="sm"
      icon="chevron-left"
      :disabled="page <= 1"
      @click="go(page - 1)"
    >
      Previous
    </AppButton>
    <p class="text-sm text-muted" aria-live="polite">
      Page <span class="font-semibold text-white">{{ page }}</span> of {{ totalPages }}
    </p>
    <AppButton
      variant="secondary"
      size="sm"
      icon-right="chevron-right"
      :disabled="page >= totalPages"
      @click="go(page + 1)"
    >
      Next
    </AppButton>
  </nav>
</template>
