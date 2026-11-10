<script setup lang="ts">
import type { DeckSummary } from '~/types/api'
import { pluralize, timeAgo } from '~/utils/format'

const props = withDefaults(
  defineProps<{ deck: DeckSummary; pinnable?: boolean; pinning?: boolean }>(),
  {
    pinnable: false,
    pinning: false,
  },
)

const emit = defineEmits<{ 'toggle-pin': [deck: DeckSummary] }>()

const updated = computed(() => timeAgo(props.deck.updatedAt))
</script>

<template>
  <article
    class="card group relative flex h-full flex-col gap-3 border-b-4 border-transparent p-5 transition-colors focus-within:border-accent hover:border-accent"
  >
    <div class="flex items-start justify-between gap-3">
      <h3 class="text-lg font-bold leading-snug">
        <!-- The whole card is clickable via this link's ::after overlay. -->
        <NuxtLink
          :to="`/decks/${deck.id}`"
          class="after:absolute after:inset-0 after:rounded-xl focus:outline-none"
        >
          {{ deck.title }}
        </NuxtLink>
      </h3>
      <button
        v-if="pinnable && deck.isOwner"
        type="button"
        class="relative z-10 -m-1 rounded-md p-1 transition-colors"
        :class="deck.pinned ? 'text-focus' : 'text-muted hover:text-white'"
        :aria-label="deck.pinned ? `Unpin ${deck.title}` : `Pin ${deck.title}`"
        :aria-pressed="deck.pinned"
        :disabled="pinning"
        @click="emit('toggle-pin', deck)"
      >
        <AppIcon name="pin" :size="18" />
      </button>
    </div>

    <p v-if="deck.description" class="line-clamp-2 text-sm text-muted">{{ deck.description }}</p>

    <div class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-2 text-xs text-muted">
      <span class="rounded-full bg-surface-sunken px-2.5 py-1 font-semibold text-white">
        {{ pluralize(deck.cardCount, 'card') }}
      </span>
      <span class="flex items-center gap-1.5">
        <UserAvatar :name="deck.owner.username" size="sm" />
        {{ deck.isOwner ? 'You' : deck.owner.username }}
      </span>
      <span v-if="deck.isOwner" class="flex items-center gap-1">
        <AppIcon :name="deck.isPublic ? 'globe' : 'lock'" :size="14" />
        {{ deck.isPublic ? 'Public' : 'Private' }}
      </span>
      <span class="ml-auto">Updated {{ updated }}</span>
    </div>
  </article>
</template>
