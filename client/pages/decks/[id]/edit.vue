<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { id, data: deck } = await useDeck()

// Only the owner may edit; others are sent to the read-only view.
if (deck.value && !deck.value.isOwner) {
  await navigateTo(`/decks/${id.value}`, { replace: true })
}

useSeoMeta({
  title: () => (deck.value ? `Edit: ${deck.value.title}` : 'Edit deck'),
  robots: 'noindex',
})

const decksApi = useDecksApi()
const { saving, serverErrors, submit } = useDeckSave(
  (input) => decksApi.update(id.value, input),
  'Changes saved',
)
</script>

<template>
  <div class="page max-w-3xl">
    <template v-if="deck?.isOwner">
      <nav aria-label="Breadcrumb">
        <NuxtLink
          :to="`/decks/${deck.id}`"
          class="inline-flex items-center gap-1 text-sm text-muted hover:text-white"
        >
          <AppIcon name="arrow-left" :size="16" />
          {{ deck.title }}
        </NuxtLink>
      </nav>
      <h1 class="text-3xl font-extrabold">Edit deck</h1>
      <DeckEditor
        :initial="deck"
        submit-label="Save changes"
        :saving="saving"
        :server-errors="serverErrors"
        @submit="submit"
        @cancel="navigateTo(`/decks/${deck.id}`)"
      />
    </template>
  </div>
</template>
