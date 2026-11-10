<script setup lang="ts">
import type { DeckSummary } from '~/types/api'
import { toApiError } from '~/utils/api-error'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Your library', robots: 'noindex' })

const decksApi = useDecksApi()
const toast = useToast()
const { search, sort, page, query } = useDeckListQuery()

const { data, status, error, refresh } = await useAsyncData(
  'library',
  () => decksApi.listOwn(query.value),
  {
    watch: [query],
  },
)

const pinningId = ref<string | null>(null)

/** Optimistic pin toggle with rollback on failure. */
async function togglePin(deck: DeckSummary) {
  if (!data.value) return
  const item = data.value.items.find((d) => d.id === deck.id)
  if (!item) return
  const previous = item.pinned
  item.pinned = !previous
  pinningId.value = deck.id
  try {
    await decksApi.update(deck.id, { pinned: item.pinned })
    toast.success(item.pinned ? `Pinned “${deck.title}”` : `Unpinned “${deck.title}”`)
    await refresh()
  } catch (err) {
    item.pinned = previous
    toast.error(toApiError(err).summary)
  } finally {
    pinningId.value = null
  }
}
</script>

<template>
  <div class="page">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-extrabold">Your library</h1>
        <p class="text-sm text-muted">
          <template v-if="data"
            >{{ data.total }} {{ data.total === 1 ? 'deck' : 'decks' }} · </template
          >pinned decks stay on top
        </p>
      </div>
      <AppButton to="/decks/new" icon="plus">New deck</AppButton>
    </header>

    <DeckFilters v-model:search="search" v-model:sort="sort" />

    <div v-if="error" class="card flex flex-col items-center gap-3 p-8 text-center" role="alert">
      <p>{{ toApiError(error).summary }}</p>
      <AppButton variant="secondary" icon="rotate" @click="refresh()">Try again</AppButton>
    </div>

    <DeckGrid
      v-else
      :decks="data?.items ?? []"
      :loading="status === 'pending' && !data"
      pinnable
      :pinning-id="pinningId"
      @toggle-pin="togglePin"
    >
      <template #empty>
        <EmptyState
          v-if="search"
          icon="search"
          title="No matching decks"
          :description="`Nothing in your library matches “${search}”.`"
        >
          <AppButton variant="secondary" @click="search = ''">Clear search</AppButton>
        </EmptyState>
        <EmptyState
          v-else
          title="Your library is empty"
          description="Create a deck or copy one from the public catalogue to get started."
        >
          <AppButton to="/decks/new" icon="plus">Create a deck</AppButton>
          <AppButton to="/explore" variant="secondary" icon="globe">Explore</AppButton>
        </EmptyState>
      </template>
    </DeckGrid>

    <AppPagination
      v-if="data"
      :page="data.page"
      :total-pages="data.totalPages"
      @change="page = $event"
    />
  </div>
</template>
