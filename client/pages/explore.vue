<script setup lang="ts">
import { toApiError } from '~/utils/api-error'

useSeoMeta({
  title: 'Explore public decks',
  description: 'Browse flashcard decks shared by the QuizDeck community and study them for free.',
})

const decksApi = useDecksApi()
const { search, sort, page, query } = useDeckListQuery()

const { data, status, error, refresh } = await useAsyncData(
  'explore',
  () => decksApi.listPublic(query.value),
  {
    watch: [query],
  },
)
</script>

<template>
  <div class="page">
    <header>
      <h1 class="text-3xl font-extrabold">Explore</h1>
      <p class="text-sm text-muted">
        Public decks shared by the community. Study any of them, or copy one into your library.
      </p>
    </header>

    <DeckFilters v-model:search="search" v-model:sort="sort" />

    <div v-if="error" class="card flex flex-col items-center gap-3 p-8 text-center" role="alert">
      <p>{{ toApiError(error).summary }}</p>
      <AppButton variant="secondary" icon="rotate" @click="refresh()">Try again</AppButton>
    </div>

    <DeckGrid v-else :decks="data?.items ?? []" :loading="status === 'pending' && !data">
      <template #empty>
        <EmptyState
          icon="search"
          :title="search ? 'No matching decks' : 'No public decks yet'"
          :description="
            search
              ? `No public deck matches “${search}”.`
              : 'Make one of your decks public to share it here.'
          "
        >
          <AppButton v-if="search" variant="secondary" @click="search = ''">Clear search</AppButton>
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
