import { toApiError } from '~/utils/api-error'

/**
 * Loads the deck named by the :id route param. A missing or private deck
 * becomes a proper 404 page (also during SSR, so crawlers get the right status).
 */
export async function useDeck() {
  const route = useRoute()
  const decksApi = useDecksApi()
  const id = computed(() => String(route.params.id))

  const result = await useAsyncData(`deck-${id.value}`, () => decksApi.get(id.value), {
    watch: [id],
  })

  if (result.error.value) {
    const apiError = toApiError(result.error.value)
    if (apiError.isNotFound || apiError.status === 400) {
      throw createError({ statusCode: 404, statusMessage: 'Deck not found', fatal: true })
    }
  }

  return { id, ...result }
}
