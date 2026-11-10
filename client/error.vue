<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const is404 = computed(() => props.error.statusCode === 404)
const title = computed(() => (is404.value ? 'Page not found' : 'Something went wrong'))
const description = computed(() =>
  is404.value
    ? 'The page or deck you are looking for does not exist, or it is private.'
    : 'An unexpected error occurred. Please try again in a moment.',
)

useSeoMeta({ title: () => title.value, robots: 'noindex' })

const goHome = () => clearError({ redirect: '/' })
</script>

<template>
  <NuxtLayout>
    <div class="page items-center py-20 text-center">
      <p class="text-7xl font-extrabold text-accent">{{ error.statusCode }}</p>
      <h1 class="text-3xl font-bold">{{ title }}</h1>
      <p class="max-w-md text-muted">{{ description }}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <AppButton icon="home" @click="goHome">Go home</AppButton>
        <AppButton variant="secondary" icon="globe" @click="clearError({ redirect: '/explore' })"
          >Explore decks</AppButton
        >
      </div>
    </div>
  </NuxtLayout>
</template>
