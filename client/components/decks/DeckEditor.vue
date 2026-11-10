<script setup lang="ts">
import type { DeckDetail, DeckInput } from '~/types/api'
import {
  LIMITS,
  type DeckFormErrors,
  hasErrors,
  moveItem,
  newCard,
  toDeckInput,
  validateDeck,
} from '~/utils/deck-form'

const props = withDefaults(
  defineProps<{
    initial?: DeckDetail | null
    submitLabel: string
    saving?: boolean
    /** Errors returned by the API, already mapped to fields. */
    serverErrors?: { title?: string; general?: string[] }
  }>(),
  { initial: null, saving: false, serverErrors: () => ({}) },
)

const emit = defineEmits<{ submit: [input: DeckInput]; cancel: [] }>()

const form = reactive({
  title: props.initial?.title ?? '',
  description: props.initial?.description ?? '',
  isPublic: props.initial?.isPublic ?? false,
  cards: props.initial?.cards.length
    ? props.initial.cards.map((c) => newCard(c))
    : [newCard(), newCard(), newCard()],
})

const errors = ref<DeckFormErrors>({ card: {} })
const submitted = ref(false)
const dirty = ref(false)

watch(
  form,
  () => {
    dirty.value = true
    if (submitted.value) errors.value = validateDeck(form)
  },
  { deep: true },
)

const titleError = computed(() => errors.value.title ?? props.serverErrors.title)
const filledCount = computed(
  () => form.cards.filter((c) => c.question.trim() || c.answer.trim()).length,
)

function addCard() {
  if (form.cards.length >= LIMITS.cards) return
  form.cards.push(newCard())
  void nextTick(() => {
    const inputs = document.querySelectorAll<HTMLTextAreaElement>('[data-card-question]')
    inputs[inputs.length - 1]?.focus()
  })
}

function removeCard(index: number) {
  form.cards.splice(index, 1)
  if (form.cards.length === 0) form.cards.push(newCard())
}

function move(index: number, delta: number) {
  form.cards = moveItem(form.cards, index, index + delta)
}

// Pointer drag-and-drop reordering (keyboard users have the move buttons).
const dragIndex = ref<number | null>(null)
const overIndex = ref<number | null>(null)
function endDrag() {
  dragIndex.value = null
  overIndex.value = null
}
function onDrop(index: number) {
  if (dragIndex.value !== null) form.cards = moveItem(form.cards, dragIndex.value, index)
  dragIndex.value = null
  overIndex.value = null
}

function submit() {
  submitted.value = true
  errors.value = validateDeck(form)
  if (hasErrors(errors.value)) {
    void nextTick(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  dirty.value = false
  emit('submit', toDeckInput(form))
}

// Warn before losing unsaved work.
onBeforeRouteLeave(() => {
  if (dirty.value && !props.saving) {
    return window.confirm('You have unsaved changes. Leave this page?')
  }
})

defineExpose({ markClean: () => (dirty.value = false) })
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit.prevent="submit">
    <div
      v-if="serverErrors.general?.length"
      class="rounded-lg border border-danger/50 bg-danger/10 px-4 py-3 text-sm"
      role="alert"
    >
      <p v-for="message in serverErrors.general" :key="message">{{ message }}</p>
    </div>

    <section class="card flex flex-col gap-4 p-5" aria-labelledby="deck-details-heading">
      <h2 id="deck-details-heading" class="sr-only">Deck details</h2>
      <AppField
        v-model="form.title"
        label="Title"
        placeholder="e.g. Spanish verbs, Biology chapter 3"
        required
        :maxlength="LIMITS.title"
        :error="titleError"
      />
      <AppField
        v-model="form.description"
        label="Description"
        placeholder="What is this deck about?"
        multiline
        :rows="2"
        :maxlength="LIMITS.description"
        :error="errors.description"
        :hint="`${form.description.length}/${LIMITS.description}`"
      />
      <label class="flex cursor-pointer items-center gap-3 self-start">
        <input
          v-model="form.isPublic"
          type="checkbox"
          class="peer sr-only"
          role="switch"
          :aria-checked="form.isPublic"
        />
        <span
          class="relative h-6 w-11 rounded-full bg-surface-sunken transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-focus"
          aria-hidden="true"
        />
        <span class="text-sm">
          <span class="font-medium">{{ form.isPublic ? 'Public' : 'Private' }}</span>
          <span class="block text-xs text-muted">
            {{
              form.isPublic ? 'Anyone can find and study this deck.' : 'Only you can see this deck.'
            }}
          </span>
        </span>
      </label>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="cards-heading">
      <div class="flex items-baseline justify-between">
        <h2 id="cards-heading" class="text-lg font-bold">Cards</h2>
        <p class="text-sm text-muted">{{ filledCount }} / {{ LIMITS.cards }}</p>
      </div>
      <p v-if="errors.cards" class="text-sm text-danger" role="alert">{{ errors.cards }}</p>

      <ol class="flex flex-col gap-3">
        <li
          v-for="(card, index) in form.cards"
          :key="card.key"
          class="card flex flex-col gap-3 p-4 transition-shadow"
          :class="{ 'ring-2 ring-accent': overIndex === index && dragIndex !== index }"
          @dragover.prevent="overIndex = index"
          @drop.prevent="onDrop(index)"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span
                class="cursor-grab text-muted active:cursor-grabbing"
                draggable="true"
                title="Drag to reorder"
                aria-hidden="true"
                @dragstart="dragIndex = index"
                @dragend="endDrag"
              >
                <AppIcon name="grip" />
              </span>
              <span class="text-sm font-bold text-muted">Card {{ index + 1 }}</span>
            </div>
            <div class="flex items-center gap-1">
              <AppButton
                variant="ghost"
                size="sm"
                icon="chevron-up"
                :label="`Move card ${index + 1} up`"
                :disabled="index === 0"
                @click="move(index, -1)"
              />
              <AppButton
                variant="ghost"
                size="sm"
                icon="chevron-down"
                :label="`Move card ${index + 1} down`"
                :disabled="index === form.cards.length - 1"
                @click="move(index, 1)"
              />
              <AppButton
                variant="ghost"
                size="sm"
                icon="trash"
                :label="`Delete card ${index + 1}`"
                @click="removeCard(index)"
              />
            </div>
          </div>
          <div class="grid gap-3 md:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <label
                :for="`q-${card.key}`"
                class="text-xs font-semibold uppercase tracking-wide text-muted"
                >Term</label
              >
              <textarea
                :id="`q-${card.key}`"
                v-model="card.question"
                data-card-question
                rows="2"
                class="field-input resize-y"
                :maxlength="LIMITS.cardText"
                placeholder="Enter term"
                :aria-invalid="errors.card[card.key]?.question ? 'true' : undefined"
              />
              <p v-if="errors.card[card.key]?.question" class="text-xs text-danger">
                {{ errors.card[card.key]?.question }}
              </p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label
                :for="`a-${card.key}`"
                class="text-xs font-semibold uppercase tracking-wide text-muted"
                >Definition</label
              >
              <textarea
                :id="`a-${card.key}`"
                v-model="card.answer"
                rows="2"
                class="field-input resize-y"
                :maxlength="LIMITS.cardText"
                placeholder="Enter definition"
                :aria-invalid="errors.card[card.key]?.answer ? 'true' : undefined"
              />
              <p v-if="errors.card[card.key]?.answer" class="text-xs text-danger">
                {{ errors.card[card.key]?.answer }}
              </p>
            </div>
          </div>
        </li>
      </ol>

      <button
        type="button"
        class="card flex items-center justify-center gap-2 border-2 border-dashed border-surface-raised py-5 font-semibold text-muted transition-colors hover:border-accent hover:text-white disabled:opacity-50"
        :disabled="form.cards.length >= LIMITS.cards"
        @click="addCard"
      >
        <AppIcon name="plus" />
        Add card
      </button>
    </section>

    <div
      class="sticky bottom-20 z-10 flex justify-end gap-2 rounded-xl bg-bg/90 py-3 backdrop-blur md:bottom-4"
    >
      <AppButton variant="secondary" :disabled="saving" @click="emit('cancel')">Cancel</AppButton>
      <AppButton type="submit" :loading="saving" icon="check">{{ submitLabel }}</AppButton>
    </div>
  </form>
</template>
