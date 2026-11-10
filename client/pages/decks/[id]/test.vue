<script setup lang="ts">
import type { QuizQuestion } from '~/types/api'
import { toApiError } from '~/utils/api-error'
import type { QuizResult } from '~/utils/quiz'
import { shuffle } from '~/utils/study'

const { id, data: deck } = await useDeck()
const decksApi = useDecksApi()

useSeoMeta({ title: () => (deck.value ? `Test: ${deck.value.title}` : 'Test'), robots: 'noindex' })

// Quizzes are random, so they are generated client-side only (no SSR/hydration mismatch).
const {
  data: quiz,
  status,
  error,
  refresh,
} = useLazyAsyncData(`quiz-${id.value}`, () => decksApi.quiz(id.value), { server: false })

const questions = ref<QuizQuestion[] | null>(null)
const result = ref<QuizResult | null>(null)
const attempt = ref(0)

watch(
  quiz,
  (value) => {
    if (value) {
      questions.value = value.questions
      result.value = null
    }
  },
  { immediate: true },
)

async function newTest() {
  result.value = null
  questions.value = null
  attempt.value++
  await refresh()
}

function retryMissed() {
  if (!result.value) return
  questions.value = shuffle(
    result.value.items
      .filter((item) => !item.correct)
      .map(({ question }) => {
        const correctText = question.options[question.correctOption]!
        const options = shuffle(question.options)
        return { ...question, options, correctOption: options.indexOf(correctText) }
      }),
  )
  result.value = null
  attempt.value++
}

function finish(value: QuizResult) {
  result.value = value
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}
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
      <h1 class="text-2xl font-extrabold">{{ result ? 'Results' : 'Test' }}</h1>

      <EmptyState
        v-if="deck.cards.length < 2"
        icon="target"
        title="Not enough cards for a test"
        description="A multiple-choice test needs at least two cards with different definitions."
      >
        <AppButton v-if="deck.isOwner" :to="`/decks/${deck.id}/edit`" icon="plus"
          >Add cards</AppButton
        >
      </EmptyState>

      <div
        v-else-if="error"
        class="card flex flex-col items-center gap-3 p-8 text-center"
        role="alert"
      >
        <p>{{ toApiError(error).summary }}</p>
        <AppButton variant="secondary" icon="rotate" @click="refresh()">Try again</AppButton>
      </div>

      <div
        v-else-if="status === 'pending' || !questions"
        class="card h-80 animate-pulse"
        aria-busy="true"
        aria-label="Preparing your test"
      />

      <QuizResults
        v-else-if="result"
        :result="result"
        :deck-id="deck.id"
        @retry="newTest"
        @retry-missed="retryMissed"
      />

      <QuizRunner v-else :key="attempt" :questions="questions" @finish="finish" />
    </template>
  </div>
</template>
