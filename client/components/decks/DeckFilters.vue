<script setup lang="ts">
import type { DeckSort, SortOrder } from '~/types/api'

const search = defineModel<string>('search', { required: true })
const sort = defineModel<string>('sort', { required: true })

const OPTIONS: Array<{ value: string; label: string; sort: DeckSort; order: SortOrder }> = [
  { value: 'updatedAt:desc', label: 'Recently updated', sort: 'updatedAt', order: 'desc' },
  { value: 'createdAt:desc', label: 'Newest first', sort: 'createdAt', order: 'desc' },
  { value: 'createdAt:asc', label: 'Oldest first', sort: 'createdAt', order: 'asc' },
  { value: 'title:asc', label: 'Title (A–Z)', sort: 'title', order: 'asc' },
  { value: 'title:desc', label: 'Title (Z–A)', sort: 'title', order: 'desc' },
]

// Debounce typing so we do not hit the API on every keystroke.
const draft = ref(search.value)
let timer: ReturnType<typeof setTimeout> | undefined
watch(draft, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => (search.value = value.trim()), 300)
})
watch(search, (value) => {
  if (value !== draft.value.trim()) draft.value = value
})
onBeforeUnmount(() => clearTimeout(timer))

const searchId = useId()
const sortId = useId()
</script>

<template>
  <div class="flex flex-col gap-3 sm:flex-row sm:items-end" role="search">
    <div class="flex-1">
      <label :for="searchId" class="sr-only">Search decks</label>
      <div class="relative">
        <AppIcon
          name="search"
          :size="18"
          class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          :id="searchId"
          v-model="draft"
          type="search"
          maxlength="100"
          placeholder="Search by title or description"
          class="field-input pl-10"
        />
      </div>
    </div>
    <div class="sm:w-56">
      <label :for="sortId" class="sr-only">Sort decks</label>
      <select :id="sortId" v-model="sort" class="field-input cursor-pointer">
        <option v-for="option in OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>
  </div>
</template>
