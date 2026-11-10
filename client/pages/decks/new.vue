<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Create a deck', robots: 'noindex' })

const decksApi = useDecksApi()
const { saving, serverErrors, submit } = useDeckSave(
  (input) => decksApi.create(input),
  'Deck created',
)
</script>

<template>
  <div class="page max-w-3xl">
    <header>
      <h1 class="text-3xl font-extrabold">Create a deck</h1>
      <p class="text-sm text-muted">Empty card rows are ignored when you save.</p>
    </header>
    <DeckEditor
      submit-label="Create deck"
      :saving="saving"
      :server-errors="serverErrors"
      @submit="submit"
      @cancel="navigateTo('/library')"
    />
  </div>
</template>
