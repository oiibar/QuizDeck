import type {
  DeckDetail,
  DeckInput,
  DeckListQuery,
  DeckSummary,
  Paginated,
  Quiz,
} from '~/types/api'

/** Thin, typed wrapper over the /decks endpoints. No state lives here. */
export function useDecksApi() {
  const api = useApi()

  return {
    listOwn: (query: DeckListQuery = {}) =>
      api<Paginated<DeckSummary>>('/decks', { query: clean(query) }),

    listPublic: (query: DeckListQuery = {}) =>
      api<Paginated<DeckSummary>>('/decks/public', { query: clean(query) }),

    get: (id: string) => api<DeckDetail>(`/decks/${encodeURIComponent(id)}`),

    create: (input: DeckInput) => api<DeckDetail>('/decks', { method: 'POST', body: input }),

    update: (id: string, input: Partial<DeckInput> & { pinned?: boolean }) =>
      api<DeckDetail>(`/decks/${encodeURIComponent(id)}`, { method: 'PATCH', body: input }),

    remove: (id: string) => api<unknown>(`/decks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    copy: (id: string) =>
      api<DeckDetail>(`/decks/${encodeURIComponent(id)}/copy`, { method: 'POST' }),

    quiz: (id: string, count?: number) =>
      api<Quiz>(`/decks/${encodeURIComponent(id)}/quiz`, { query: count ? { count } : {} }),
  }
}

/** Drop empty values so URLs stay clean and the API's defaults apply. */
function clean(query: DeckListQuery): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Record<string, string | number>
}
