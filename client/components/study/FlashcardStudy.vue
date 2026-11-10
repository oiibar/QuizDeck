<script setup lang="ts">
import type { Card } from '~/types/api'
import { StudySession, shuffle } from '~/utils/study'

const props = defineProps<{ cards: Card[]; deckId: string }>()

const session = ref(new StudySession(props.cards))
const shuffled = ref(false)

const current = computed(() => session.value.current)
const progress = computed(() => Math.round((session.value.marks.size / props.cards.length) * 100))

function restart(cards: readonly Card[] = props.cards) {
  session.value = new StudySession(shuffled.value ? shuffle(cards) : [...cards])
}

function toggleShuffle() {
  shuffled.value = !shuffled.value
  restart()
}

function reviewLearning() {
  const cards = session.value.learningIndexes.map((i) => session.value.cards[i]!)
  restart(cards)
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  if (session.value.finished) return
  // Buttons and links handle Space/Enter natively (the card itself is a button).
  const onControl = !!target && ['BUTTON', 'A'].includes(target.tagName)
  switch (event.key) {
    case ' ':
    case 'Enter':
      if (onControl) return
      event.preventDefault()
      session.value.flip()
      break
    case 'ArrowRight':
      session.value.next()
      break
    case 'ArrowLeft':
      session.value.prev()
      break
    case '1':
      if (session.value.flipped) session.value.mark('learning')
      break
    case '2':
      if (session.value.flipped) session.value.mark('known')
      break
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex-1">
        <div
          class="h-2 overflow-hidden rounded-full bg-surface-sunken"
          role="progressbar"
          :aria-valuenow="session.marks.size"
          aria-valuemin="0"
          :aria-valuemax="session.cards.length"
          aria-label="Cards reviewed"
        >
          <div class="h-full bg-success transition-all" :style="{ width: `${progress}%` }" />
        </div>
        <p class="mt-1 text-xs text-muted">
          {{ session.marks.size }} of {{ session.cards.length }} reviewed ·
          {{ session.knownCount }} known
        </p>
      </div>
      <AppButton
        variant="secondary"
        size="sm"
        icon="shuffle"
        :aria-pressed="shuffled"
        @click="toggleShuffle"
      >
        {{ shuffled ? 'Shuffled' : 'Shuffle' }}
      </AppButton>
    </div>

    <!-- Finished summary -->
    <div
      v-if="session.finished"
      class="card flex flex-col items-center gap-4 p-8 text-center"
      role="status"
    >
      <div
        class="flex h-14 w-14 items-center justify-center rounded-full bg-success/20 text-success"
      >
        <AppIcon name="check" :size="28" />
      </div>
      <h2 class="text-2xl font-bold">Round complete</h2>
      <p class="text-muted">
        You knew <strong class="text-white">{{ session.knownCount }}</strong> of
        {{ session.cards.length }} cards.
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <AppButton v-if="session.learningIndexes.length" icon="rotate" @click="reviewLearning">
          Review {{ session.learningIndexes.length }} still learning
        </AppButton>
        <AppButton variant="secondary" icon="rotate" @click="restart()">Start over</AppButton>
        <AppButton variant="secondary" icon="target" :to="`/decks/${deckId}/test`"
          >Take a test</AppButton
        >
      </div>
    </div>

    <!-- Card -->
    <template v-else-if="current">
      <button
        type="button"
        class="flip-scene group relative min-h-[18rem] w-full rounded-2xl text-left sm:min-h-[22rem]"
        :aria-label="session.flipped ? 'Show term' : 'Show definition'"
        @click="session.flip()"
      >
        <span class="flip-card absolute inset-0" :class="{ 'is-flipped': session.flipped }">
          <span class="flip-face card flex flex-col items-center justify-center gap-4 p-8">
            <span class="text-xs font-semibold uppercase tracking-widest text-muted">Term</span>
            <span
              class="whitespace-pre-wrap break-words text-center text-2xl font-semibold sm:text-3xl"
              aria-live="polite"
            >
              {{ current.question }}
            </span>
            <span class="text-xs text-muted">Click or press Space to flip</span>
          </span>
          <span
            class="flip-face flip-back card flex flex-col items-center justify-center gap-4 bg-surface-raised p-8"
          >
            <span class="text-xs font-semibold uppercase tracking-widest text-accent"
              >Definition</span
            >
            <span
              class="whitespace-pre-wrap break-words text-center text-2xl font-semibold sm:text-3xl"
              aria-live="polite"
            >
              {{ session.flipped ? current.answer : '' }}
            </span>
          </span>
        </span>
      </button>

      <div class="flex flex-col items-center gap-4">
        <div v-if="session.flipped" class="flex gap-3">
          <AppButton variant="secondary" size="lg" @click="session.mark('learning')">
            Still learning
            <kbd class="ml-1 hidden rounded bg-surface-sunken px-1.5 text-xs sm:inline">1</kbd>
          </AppButton>
          <AppButton size="lg" icon="check" @click="session.mark('known')">
            Got it
            <kbd class="ml-1 hidden rounded bg-primary-muted px-1.5 text-xs sm:inline">2</kbd>
          </AppButton>
        </div>
        <div class="flex items-center gap-4">
          <AppButton
            variant="secondary"
            icon="arrow-left"
            label="Previous card"
            :disabled="session.index === 0"
            @click="session.prev()"
          />
          <p class="min-w-16 text-center text-sm font-semibold" aria-live="polite">
            {{ session.index + 1 }} / {{ session.cards.length }}
          </p>
          <AppButton
            variant="secondary"
            icon="arrow-right"
            label="Next card"
            :disabled="session.index >= session.cards.length - 1"
            @click="session.next()"
          />
        </div>
        <p class="hidden text-xs text-muted sm:block">
          Shortcuts: Space flip · ← → navigate · 1/2 grade
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.flip-scene {
  perspective: 1200px;
}
.flip-card {
  transform-style: preserve-3d;
  transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.flip-card.is-flipped {
  transform: rotateY(180deg);
}
.flip-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.flip-back {
  transform: rotateY(180deg);
}
</style>
