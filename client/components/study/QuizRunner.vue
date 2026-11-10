<script setup lang="ts">
import type { QuizQuestion } from '~/types/api'
import { type QuizResult, scoreQuiz } from '~/utils/quiz'

const props = defineProps<{ questions: QuizQuestion[] }>()
const emit = defineEmits<{ finish: [result: QuizResult] }>()

const index = ref(0)
const answers = ref(new Map<number, number>())
const confirmOpen = ref(false)

const question = computed(() => props.questions[index.value]!)
const selected = computed(() => answers.value.get(index.value))
const isLast = computed(() => index.value === props.questions.length - 1)
const unanswered = computed(() => props.questions.length - answers.value.size)
const groupId = useId()

function choose(option: number) {
  const next = new Map(answers.value)
  next.set(index.value, option)
  answers.value = next
}

function submit(force = false) {
  if (!force && unanswered.value > 0) {
    confirmOpen.value = true
    return
  }
  confirmOpen.value = false
  emit('finish', scoreQuiz(props.questions, answers.value))
}

/** Arrow keys move within the radio group, number keys pick directly. */
function onKeydown(event: KeyboardEvent) {
  const count = question.value.options.length
  const n = Number.parseInt(event.key, 10)
  if (n >= 1 && n <= count) {
    choose(n - 1)
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    event.preventDefault()
    choose(((selected.value ?? -1) + 1) % count)
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault()
    choose(((selected.value ?? 0) - 1 + count) % count)
  }
}

watch(index, () => nextTick(() => document.getElementById(`${groupId}-q`)?.focus()))
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <div class="flex justify-between text-xs text-muted">
        <span>Question {{ index + 1 }} of {{ questions.length }}</span>
        <span>{{ answers.size }} answered</span>
      </div>
      <div
        class="mt-1 h-2 overflow-hidden rounded-full bg-surface-sunken"
        role="progressbar"
        :aria-valuenow="index + 1"
        aria-valuemin="1"
        :aria-valuemax="questions.length"
        aria-label="Quiz progress"
      >
        <div
          class="h-full bg-primary transition-all"
          :style="{ width: `${((index + 1) / questions.length) * 100}%` }"
        />
      </div>
    </div>

    <section class="card flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest text-muted">Term</p>
        <h2
          :id="`${groupId}-q`"
          tabindex="-1"
          class="mt-2 whitespace-pre-wrap break-words text-2xl font-semibold outline-none"
        >
          {{ question.question }}
        </h2>
      </div>

      <div>
        <p :id="`${groupId}-label`" class="mb-3 text-sm font-medium text-muted">
          Choose the correct definition
        </p>
        <div
          role="radiogroup"
          :aria-labelledby="`${groupId}-label`"
          class="grid gap-3 sm:grid-cols-2"
          @keydown="onKeydown"
        >
          <button
            v-for="(option, i) in question.options"
            :key="`${index}-${i}`"
            type="button"
            role="radio"
            :aria-checked="selected === i"
            :tabindex="selected === i || (selected === undefined && i === 0) ? 0 : -1"
            class="flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors"
            :class="
              selected === i
                ? 'border-accent bg-primary/40 shadow-[0_0_0_1px_theme(colors.accent)]'
                : 'border-surface-raised bg-surface-sunken hover:border-accent/50'
            "
            @click="choose(i)"
          >
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold"
              :class="selected === i ? 'bg-accent text-bg' : 'bg-surface text-muted'"
              aria-hidden="true"
            >
              {{ i + 1 }}
            </span>
            <span class="whitespace-pre-wrap break-words">{{ option }}</span>
          </button>
        </div>
      </div>
    </section>

    <div class="flex items-center justify-between gap-2">
      <AppButton variant="secondary" icon="arrow-left" :disabled="index === 0" @click="index--">
        Back
      </AppButton>
      <AppButton v-if="!isLast" icon-right="arrow-right" @click="index++">
        {{ selected === undefined ? 'Skip' : 'Next' }}
      </AppButton>
      <AppButton v-else icon="check" @click="submit()">Submit test</AppButton>
    </div>

    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Submit with unanswered questions?"
      :description="`${unanswered} of ${questions.length} questions have no answer and will count as incorrect.`"
      confirm-label="Submit anyway"
      @confirm="submit(true)"
    />
  </div>
</template>
