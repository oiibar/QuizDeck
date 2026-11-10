<script setup lang="ts">
/**
 * Labelled input with hint, error and (for passwords) a visibility toggle.
 * Errors are announced and linked to the input via aria-describedby.
 */
const model = defineModel<string>({ required: true })

const props = withDefaults(
  defineProps<{
    label: string
    type?: 'text' | 'email' | 'password' | 'search'
    error?: string
    hint?: string
    autocomplete?: string
    placeholder?: string
    required?: boolean
    maxlength?: number
    multiline?: boolean
    rows?: number
  }>(),
  {
    type: 'text',
    error: undefined,
    hint: undefined,
    autocomplete: undefined,
    placeholder: undefined,
    required: false,
    maxlength: undefined,
    multiline: false,
    rows: 3,
  },
)

const id = useId()
const showPassword = ref(false)
const inputType = computed(() =>
  props.type === 'password' && showPassword.value ? 'text' : props.type,
)
const describedBy = computed(
  () =>
    [props.error ? `${id}-error` : '', props.hint ? `${id}-hint` : ''].filter(Boolean).join(' ') ||
    undefined,
)
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-sm font-medium text-white">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
    </label>
    <div class="relative">
      <textarea
        v-if="multiline"
        :id="id"
        v-model="model"
        class="field-input resize-y"
        :rows="rows"
        :placeholder="placeholder"
        :required="required"
        :maxlength="maxlength"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
      />
      <input
        v-else
        :id="id"
        v-model="model"
        :type="inputType"
        class="field-input"
        :class="{ 'pr-11': type === 'password' }"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :required="required"
        :maxlength="maxlength"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted hover:text-white"
        :aria-label="showPassword ? 'Hide password' : 'Show password'"
        :aria-pressed="showPassword"
        @click="showPassword = !showPassword"
      >
        <AppIcon :name="showPassword ? 'eye-off' : 'eye'" :size="18" />
      </button>
    </div>
    <p v-if="hint && !error" :id="`${id}-hint`" class="text-xs text-muted">{{ hint }}</p>
    <p
      v-if="error"
      :id="`${id}-error`"
      class="flex items-center gap-1 text-xs text-danger"
      role="alert"
    >
      <AppIcon name="alert" :size="14" />
      {{ error }}
    </p>
  </div>
</template>
