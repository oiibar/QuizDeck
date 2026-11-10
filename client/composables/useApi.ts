import type { ApiClient } from '~/plugins/00.api'

/** Typed access to the shared API client. */
export const useApi = (): ApiClient => useNuxtApp().$api as ApiClient
