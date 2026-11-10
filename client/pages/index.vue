<script setup lang="ts">
const auth = useAuthStore()
const decksApi = useDecksApi()

useSeoMeta({ title: 'Flashcards that stick' })

// Logged-in dashboard data (pinned + recent). Skipped for visitors.
const { data: mine, status: mineStatus } = await useAsyncData(
  'home-mine',
  () => (auth.isAuthenticated ? decksApi.listOwn({ limit: 6 }) : Promise.resolve(null)),
  { watch: [() => auth.isAuthenticated] },
)

const { data: popular, status: popularStatus } = await useAsyncData('home-public', () =>
  decksApi.listPublic({ limit: 3, sort: 'updatedAt' }),
)

const FEATURES = [
  {
    icon: 'layers',
    title: 'Build decks in minutes',
    text: 'Add terms and definitions, reorder by drag or keyboard, and keep decks private or share them.',
  },
  {
    icon: 'rotate',
    title: 'Study with flip cards',
    text: 'Flip, self-grade and loop over the cards you are still learning until they stick.',
  },
  {
    icon: 'target',
    title: 'Test yourself',
    text: 'Auto-generated multiple-choice tests use the other answers in your deck as distractors.',
  },
] as const
</script>

<template>
  <div class="page">
    <!-- Dashboard -->
    <template v-if="auth.user">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-sm text-muted">Welcome back</p>
          <h1 class="text-3xl font-extrabold">{{ auth.user.username }}</h1>
        </div>
        <div class="flex gap-2">
          <AppButton to="/decks/new" icon="plus">New deck</AppButton>
          <AppButton to="/library" variant="secondary" icon="library">Library</AppButton>
        </div>
      </header>

      <section aria-labelledby="recent-heading" class="flex flex-col gap-4">
        <div class="flex items-baseline justify-between">
          <h2 id="recent-heading" class="text-xl font-bold">Your decks</h2>
          <NuxtLink
            v-if="mine?.total"
            to="/library"
            class="text-sm font-semibold text-accent hover:underline"
          >
            View all {{ mine.total }}
          </NuxtLink>
        </div>
        <DeckGrid :decks="mine?.items ?? []" :loading="mineStatus === 'pending'" :skeletons="3">
          <template #empty>
            <EmptyState
              icon="layers"
              title="Create your first deck"
              description="Decks hold your flashcards. Start with a handful of terms; you can always add more."
            >
              <AppButton to="/decks/new" icon="plus">Create a deck</AppButton>
              <AppButton to="/explore" variant="secondary" icon="globe"
                >Browse public decks</AppButton
              >
            </EmptyState>
          </template>
        </DeckGrid>
      </section>
    </template>

    <!-- Landing -->
    <template v-else>
      <section class="flex flex-col items-center gap-6 py-8 text-center md:py-16">
        <span class="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-accent"
          >Free to use</span
        >
        <h1 class="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
          Flashcards that <span class="text-accent">actually stick</span>.
        </h1>
        <p class="max-w-xl text-lg text-muted">
          Create decks, study them with flip cards, and test yourself with multiple-choice quizzes
          generated from your own material.
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <AppButton to="/auth/signup" size="lg" icon-right="arrow-right">Get started</AppButton>
          <AppButton to="/explore" size="lg" variant="secondary" icon="globe"
            >Explore decks</AppButton
          >
        </div>
      </section>

      <section aria-label="Features" class="grid gap-4 md:grid-cols-3">
        <div v-for="feature in FEATURES" :key="feature.title" class="card flex flex-col gap-3 p-6">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/25 text-accent"
          >
            <AppIcon :name="feature.icon" />
          </div>
          <h2 class="font-bold">{{ feature.title }}</h2>
          <p class="text-sm text-muted">{{ feature.text }}</p>
        </div>
      </section>
    </template>

    <section aria-labelledby="popular-heading" class="flex flex-col gap-4">
      <div class="flex items-baseline justify-between">
        <h2 id="popular-heading" class="text-xl font-bold">Recently updated public decks</h2>
        <NuxtLink to="/explore" class="text-sm font-semibold text-accent hover:underline"
          >Explore all</NuxtLink
        >
      </div>
      <DeckGrid :decks="popular?.items ?? []" :loading="popularStatus === 'pending'" :skeletons="3">
        <template #empty>
          <EmptyState
            icon="globe"
            title="No public decks yet"
            description="Be the first to share a deck with everyone."
          />
        </template>
      </DeckGrid>
    </section>
  </div>
</template>
