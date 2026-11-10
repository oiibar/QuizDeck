import type { DeckListQuery, DeckSort, SortOrder } from '~/types/api'

const SORTS: DeckSort[] = ['updatedAt', 'createdAt', 'title']
const DEFAULT_SORT = 'updatedAt:desc'

/**
 * List state (search, sort, page) lives in the URL so it survives reloads,
 * is shareable, and works with the browser back button.
 */
export function useDeckListQuery(pageSize = 12) {
  const route = useRoute()
  const router = useRouter()

  const read = (key: string) =>
    typeof route.query[key] === 'string' ? (route.query[key] as string) : ''

  const search = computed({
    get: () => read('q'),
    set: (q: string) => update({ q: q || undefined, page: undefined }),
  })

  const sort = computed({
    get: () => {
      const value = read('sort')
      const [field, order] = value.split(':')
      return SORTS.includes(field as DeckSort) && (order === 'asc' || order === 'desc')
        ? value
        : DEFAULT_SORT
    },
    set: (value: string) =>
      update({ sort: value === DEFAULT_SORT ? undefined : value, page: undefined }),
  })

  const page = computed({
    get: () => Math.max(1, Number.parseInt(read('page'), 10) || 1),
    set: (value: number) => update({ page: value > 1 ? String(value) : undefined }),
  })

  const query = computed<DeckListQuery>(() => {
    const [field, order] = sort.value.split(':') as [DeckSort, SortOrder]
    return {
      search: search.value || undefined,
      sort: field,
      order,
      page: page.value,
      limit: pageSize,
    }
  })

  function update(patch: Record<string, string | undefined>) {
    const merged: Record<string, unknown> = { ...route.query, ...patch }
    const next = Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== undefined))
    void router.replace({ query: next as Record<string, string> })
  }

  return { search, sort, page, query }
}
