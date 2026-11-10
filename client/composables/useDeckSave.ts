import type { DeckDetail, DeckInput } from '~/types/api'
import { fieldErrors, toApiError } from '~/utils/api-error'

/** Shared submit logic for the create and edit pages. */
export function useDeckSave(
  save: (input: DeckInput) => Promise<DeckDetail>,
  successMessage: string,
) {
  const toast = useToast()
  const saving = ref(false)
  const serverErrors = ref<{ title?: string; general?: string[] }>({})

  async function submit(input: DeckInput) {
    saving.value = true
    serverErrors.value = {}
    try {
      const deck = await save(input)
      toast.success(successMessage)
      await navigateTo(`/decks/${deck.id}`)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 409) {
        serverErrors.value = { title: apiError.messages[0] }
      } else if (apiError.status === 400) {
        const { byField, general } = fieldErrors(apiError, { title: /^title/i })
        serverErrors.value = { title: byField.title, general }
      } else {
        toast.error(apiError.summary)
      }
    } finally {
      saving.value = false
    }
  }

  return { saving, serverErrors, submit }
}
