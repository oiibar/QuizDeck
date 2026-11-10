<script setup lang="ts">
import { toApiError } from '~/utils/api-error'
import { formatDate, pluralize } from '~/utils/format'

const auth = useAuthStore()
const toast = useToast()
const decksApi = useDecksApi()
const { id, data: deck, error, refresh } = await useDeck()

useSeoMeta({
  title: () => deck.value?.title ?? 'Deck',
  description: () =>
    deck.value
      ? `${deck.value.description || deck.value.title} · ${pluralize(deck.value.cardCount, 'flashcard')} by ${deck.value.owner.username}.`
      : undefined,
  robots: () => (deck.value?.isPublic ? 'index, follow' : 'noindex'),
})

const deleteOpen = ref(false)
const deleting = ref(false)
const copying = ref(false)
const showAll = ref(false)

const visibleCards = computed(
  () => (showAll.value ? deck.value?.cards : deck.value?.cards.slice(0, 10)) ?? [],
)

async function remove() {
  deleting.value = true
  try {
    await decksApi.remove(id.value)
    deleteOpen.value = false
    toast.success('Deck deleted')
    await navigateTo('/library')
  } catch (err) {
    toast.error(toApiError(err).summary)
  } finally {
    deleting.value = false
  }
}

async function copy() {
  if (!auth.isAuthenticated) {
    await navigateTo({ path: '/auth/login', query: { redirect: `/decks/${id.value}` } })
    return
  }
  copying.value = true
  try {
    const created = await decksApi.copy(id.value)
    toast.success(`Copied to your library as “${created.title}”`)
    await navigateTo(`/decks/${created.id}`)
  } catch (err) {
    toast.error(toApiError(err).summary)
  } finally {
    copying.value = false
  }
}
</script>

<template>
  <div class="page">
    <div v-if="error" class="card flex flex-col items-center gap-3 p-8 text-center" role="alert">
      <p>{{ toApiError(error).summary }}</p>
      <AppButton variant="secondary" icon="rotate" @click="refresh()">Try again</AppButton>
    </div>

    <template v-else-if="deck">
      <nav aria-label="Breadcrumb">
        <NuxtLink
          :to="deck.isOwner ? '/library' : '/explore'"
          class="inline-flex items-center gap-1 text-sm text-muted hover:text-white"
        >
          <AppIcon name="arrow-left" :size="16" />
          {{ deck.isOwner ? 'Library' : 'Explore' }}
        </NuxtLink>
      </nav>

      <header class="flex flex-col gap-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <h1 class="break-words text-3xl font-extrabold md:text-4xl">{{ deck.title }}</h1>
            <p v-if="deck.description" class="mt-2 max-w-2xl whitespace-pre-wrap text-muted">
              {{ deck.description }}
            </p>
          </div>
          <div v-if="deck.isOwner" class="flex gap-2">
            <AppButton :to="`/decks/${deck.id}/edit`" variant="secondary" icon="edit"
              >Edit</AppButton
            >
            <AppButton
              variant="secondary"
              icon="trash"
              label="Delete deck"
              @click="deleteOpen = true"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
          <span class="flex items-center gap-2">
            <UserAvatar :name="deck.owner.username" size="sm" />
            {{ deck.isOwner ? 'You' : deck.owner.username }}
          </span>
          <span>{{ pluralize(deck.cardCount, 'card') }}</span>
          <span class="flex items-center gap-1">
            <AppIcon :name="deck.isPublic ? 'globe' : 'lock'" :size="14" />
            {{ deck.isPublic ? 'Public' : 'Private' }}
          </span>
          <span>Updated {{ formatDate(deck.updatedAt) }}</span>
        </div>
      </header>

      <section aria-label="Study modes" class="grid gap-3 sm:grid-cols-2">
        <NuxtLink
          :to="`/decks/${deck.id}/study`"
          class="card group flex items-center gap-4 p-5 transition-colors hover:bg-surface-raised"
        >
          <span
            class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/25 text-accent"
          >
            <AppIcon name="layers" :size="24" />
          </span>
          <span>
            <span class="block font-bold">Flashcards</span>
            <span class="block text-sm text-muted">Flip, self-grade and review what you miss</span>
          </span>
          <AppIcon name="chevron-right" class="ml-auto text-muted group-hover:text-white" />
        </NuxtLink>
        <NuxtLink
          :to="`/decks/${deck.id}/test`"
          class="card group flex items-center gap-4 p-5 transition-colors hover:bg-surface-raised"
        >
          <span
            class="flex h-12 w-12 items-center justify-center rounded-xl bg-success/15 text-success"
          >
            <AppIcon name="target" :size="24" />
          </span>
          <span>
            <span class="block font-bold">Test</span>
            <span class="block text-sm text-muted">Multiple choice, scored with a full review</span>
          </span>
          <AppIcon name="chevron-right" class="ml-auto text-muted group-hover:text-white" />
        </NuxtLink>
      </section>

      <div v-if="!deck.isOwner" class="card flex flex-wrap items-center justify-between gap-3 p-4">
        <p class="text-sm text-muted">Want to edit this deck? Copy it into your own library.</p>
        <AppButton variant="secondary" icon="copy" :loading="copying" @click="copy"
          >Copy to library</AppButton
        >
      </div>

      <section aria-labelledby="cards-heading" class="flex flex-col gap-3">
        <h2 id="cards-heading" class="text-xl font-bold">Cards in this deck</h2>
        <ol class="flex flex-col gap-2">
          <li
            v-for="(card, index) in visibleCards"
            :key="index"
            class="card grid gap-2 p-4 md:grid-cols-[3rem_1fr_1fr] md:gap-6"
          >
            <span class="text-sm font-bold text-muted">{{ index + 1 }}</span>
            <p class="whitespace-pre-wrap break-words font-semibold">{{ card.question }}</p>
            <p class="whitespace-pre-wrap break-words text-muted">{{ card.answer }}</p>
          </li>
        </ol>
        <AppButton
          v-if="deck.cards.length > 10"
          variant="ghost"
          :icon="showAll ? 'chevron-up' : 'chevron-down'"
          @click="showAll = !showAll"
        >
          {{ showAll ? 'Show fewer' : `Show all ${deck.cards.length} cards` }}
        </AppButton>
      </section>

      <ConfirmDialog
        v-model:open="deleteOpen"
        title="Delete this deck?"
        :description="`“${deck.title}” and its ${pluralize(deck.cardCount, 'card')} will be permanently deleted.`"
        confirm-label="Delete deck"
        danger
        :loading="deleting"
        @confirm="remove"
      />
    </template>
  </div>
</template>
