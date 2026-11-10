<script setup lang="ts">
const config = useRuntimeConfig()
const route = useRoute()

const canonical = computed(() => `${config.public.siteUrl.replace(/\/+$/, '')}${route.path}`)

useHead({
  link: [{ rel: 'canonical', href: canonical }],
})

useSeoMeta({
  title: 'Flashcards that stick',
  description:
    'QuizDeck lets you build flashcard decks, study them with flip cards and test yourself with auto-generated multiple-choice quizzes.',
  ogSiteName: 'QuizDeck',
  ogType: 'website',
  ogUrl: canonical,
  ogImage: `${config.public.siteUrl.replace(/\/+$/, '')}/og-image.png`,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <NuxtLoadingIndicator color="#A8B1FF" :height="2" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ToastHost />
</template>
