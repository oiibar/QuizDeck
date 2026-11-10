<script setup lang="ts">
import type { DeckSummary } from '~/types/api'

withDefaults(
  defineProps<{
    decks: DeckSummary[]
    loading?: boolean
    pinnable?: boolean
    pinningId?: string | null
    skeletons?: number
  }>(),
  { loading: false, pinnable: false, pinningId: null, skeletons: 6 },
)

const emit = defineEmits<{ 'toggle-pin': [deck: DeckSummary] }>()
</script>

<template>
  <div :aria-busy="loading || undefined">
    <ul v-if="loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading decks">
      <li v-for="n in skeletons" :key="n" class="card h-40 animate-pulse p-5">
        <div class="h-5 w-2/3 rounded bg-surface-raised" />
        <div class="mt-3 h-3 w-full rounded bg-surface-raised/70" />
        <div class="mt-2 h-3 w-4/5 rounded bg-surface-raised/70" />
        <div class="mt-8 h-5 w-20 rounded-full bg-surface-raised/70" />
      </li>
    </ul>
    <ul v-else-if="decks.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="deck in decks" :key="deck.id">
        <DeckCard
          :deck="deck"
          :pinnable="pinnable"
          :pinning="pinningId === deck.id"
          @toggle-pin="emit('toggle-pin', $event)"
        />
      </li>
    </ul>
    <slot v-else name="empty" />
  </div>
</template>
