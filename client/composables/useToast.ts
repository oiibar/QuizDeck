export type ToastKind = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  kind: ToastKind
  message: string
}

const DEFAULT_DURATION_MS = 4500
let nextId = 1

/**
 * Minimal toast system rendered by <ToastHost> into an aria-live region.
 * State is client-only; toasts triggered during SSR are ignored.
 */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  const dismiss = (id: number) => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  const push = (kind: ToastKind, message: string, duration = DEFAULT_DURATION_MS) => {
    if (import.meta.server) return
    const id = nextId++
    toasts.value = [...toasts.value.slice(-3), { id, kind, message }]
    if (duration > 0) setTimeout(() => dismiss(id), duration)
  }

  return {
    toasts,
    dismiss,
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message, 7000),
    info: (message: string) => push('info', message),
  }
}
