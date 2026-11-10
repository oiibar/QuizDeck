<script setup lang="ts">
const { data: deck } = await useDeck()

useSeoMeta({
  title: () => (deck.value ? `Study: ${deck.value.title}` : 'Study'),
  robots: 'noindex',
})
</script>

<template>
  <div class="page max-w-3xl">
    <template v-if="deck">
      <nav aria-label="Breadcrumb">
        <NuxtLink
          :to="`/decks/${deck.id}`"
          class="inline-flex items-center gap-1 text-sm text-muted hover:text-white"
        >
          <AppIcon name="arrow-left" :size="16" />
          {{ deck.title }}
        </NuxtLink>
      </nav>
      <h1 class="text-2xl font-extrabold">Flashcards</h1>
      <FlashcardStudy :cards="deck.cards" :deck-id="deck.id" />
    </template>
  </div>
</template>
