<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

withDefaults(
  defineProps<{
    title: string
    description?: string
    confirmLabel?: string
    danger?: boolean
    loading?: boolean
  }>(),
  { description: undefined, confirmLabel: 'Confirm', danger: false, loading: false },
)

const emit = defineEmits<{ confirm: [] }>()
</script>

<template>
  <AppModal v-model:open="open" :title="title" :description="description">
    <slot />
    <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <AppButton variant="secondary" data-autofocus :disabled="loading" @click="open = false">
        Cancel
      </AppButton>
      <AppButton
        :variant="danger ? 'danger' : 'primary'"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </AppButton>
    </div>
  </AppModal>
</template>
