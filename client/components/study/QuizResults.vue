<script setup lang="ts">
import { type QuizResult, resultHeadline } from '~/utils/quiz'

const props = defineProps<{ result: QuizResult; deckId: string }>()
const emit = defineEmits<{ retry: []; 'retry-missed': [] }>()

const missed = computed(() => props.result.items.filter((i) => !i.correct).length)
const ringStyle = computed(() => ({
  background: `conic-gradient(#3DD68C ${props.result.percent * 3.6}deg, #1B1F44 0deg)`,
}))
</script>

<template>
  <div class="flex flex-col gap-6">
    <section
      class="card flex flex-col items-center gap-4 p-8 text-center"
      aria-labelledby="result-heading"
    >
      <div class="flex h-32 w-32 items-center justify-center rounded-full p-2" :style="ringStyle">
        <div
          class="flex h-full w-full flex-col items-center justify-center rounded-full bg-surface"
        >
          <span class="text-3xl font-extrabold">{{ result.percent }}%</span>
        </div>
      </div>
      <h2 id="result-heading" class="text-2xl font-bold">{{ resultHeadline(result.percent) }}</h2>
      <p class="text-muted" role="status">
        You answered <strong class="text-white">{{ result.correct }}</strong> of
        {{ result.total }} correctly.
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <AppButton v-if="missed" icon="rotate" @click="emit('retry-missed')"
          >Retry {{ missed }} missed</AppButton
        >
        <AppButton variant="secondary" icon="shuffle" @click="emit('retry')">New test</AppButton>
        <AppButton variant="secondary" icon="layers" :to="`/decks/${deckId}/study`"
          >Study flashcards</AppButton
        >
      </div>
    </section>

    <section aria-labelledby="review-heading" class="flex flex-col gap-3">
      <h2 id="review-heading" class="text-lg font-bold">Review</h2>
      <ol class="flex flex-col gap-3">
        <li
          v-for="(item, i) in result.items"
          :key="i"
          class="card flex flex-col gap-2 border-l-4 p-4"
          :class="item.correct ? 'border-success' : 'border-danger'"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="font-semibold">
              <span class="text-muted">{{ i + 1 }}.</span> {{ item.question.question }}
            </p>
            <span
              class="flex shrink-0 items-center gap-1 text-xs font-semibold"
              :class="item.correct ? 'text-success' : 'text-danger'"
            >
              <AppIcon :name="item.correct ? 'check' : 'x'" :size="14" />
              {{
                item.correct ? 'Correct' : item.selectedOption === null ? 'Skipped' : 'Incorrect'
              }}
            </span>
          </div>
          <p v-if="!item.correct && item.selectedOption !== null" class="text-sm">
            <span class="text-muted">Your answer: </span>
            <span class="text-danger line-through decoration-danger/60">{{
              item.question.options[item.selectedOption]
            }}</span>
          </p>
          <p class="text-sm">
            <span class="text-muted">Correct answer: </span>
            <span class="text-success">{{
              item.question.options[item.question.correctOption]
            }}</span>
          </p>
        </li>
      </ol>
    </section>
  </div>
</template>
