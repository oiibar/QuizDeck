import type { ApiErrorBody } from '~/types/api'

/**
 * The single error type the UI deals with. Every failed request, whatever
 * its cause (HTTP error, network failure, timeout), is normalised to this.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly messages: string[],
    public readonly requestId?: string,
  ) {
    super(messages[0] ?? 'Something went wrong')
    this.name = 'ApiError'
  }

  get isNetwork() {
    return this.status === 0
  }

  get isUnauthorized() {
    return this.status === 401
  }

  get isNotFound() {
    return this.status === 404
  }

  /** Human summary suitable for a toast. */
  get summary(): string {
    if (this.isNetwork) return 'Cannot reach the server. Check your connection and try again.'
    if (this.status === 429) return 'Too many attempts. Please wait a minute and try again.'
    if (this.status >= 500) return 'Something went wrong on our side. Please try again.'
    return this.messages[0] ?? 'Request failed'
  }
}

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && 'statusCode' in value && 'message' in value

/** Converts anything thrown by $fetch into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  const fetchError = error as {
    statusCode?: number
    status?: number
    data?: unknown
    response?: { status?: number }
  }
  const status = fetchError?.statusCode ?? fetchError?.status ?? fetchError?.response?.status ?? 0

  if (isErrorBody(fetchError?.data)) {
    const { message, requestId } = fetchError.data
    return new ApiError(status, Array.isArray(message) ? message : [message], requestId)
  }

  return new ApiError(status, [status ? `Request failed (${status})` : 'Network error'])
}

/**
 * Maps class-validator messages back to form fields by their leading word
 * ("Title is required" -> title). Messages that do not map stay general.
 */
export function fieldErrors(
  error: ApiError,
  fields: Record<string, RegExp>,
): { byField: Record<string, string>; general: string[] } {
  const byField: Record<string, string> = {}
  const general: string[] = []
  for (const message of error.messages) {
    const field = Object.entries(fields).find(([, pattern]) => pattern.test(message))?.[0]
    if (field && !byField[field]) byField[field] = message
    else if (!field) general.push(message)
  }
  return { byField, general }
}
