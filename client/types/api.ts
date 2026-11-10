/** Types mirroring the API contract (see docs/api.md and /api/docs). */

export interface User {
  id: string
  email: string
  username: string
  emailVerifiedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  accessTokenExpiresIn: number
}

export interface Card {
  question: string
  answer: string
}

export interface DeckOwner {
  id: string
  username: string
}

export interface DeckSummary {
  id: string
  title: string
  description: string
  isPublic: boolean
  pinned: boolean
  cardCount: number
  owner: DeckOwner
  isOwner: boolean
  createdAt: string
  updatedAt: string
}

export interface DeckDetail extends DeckSummary {
  cards: Card[]
}

export interface DeckInput {
  title: string
  description: string
  isPublic: boolean
  cards: Card[]
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type DeckSort = 'updatedAt' | 'createdAt' | 'title'
export type SortOrder = 'asc' | 'desc'

export interface DeckListQuery {
  page?: number
  limit?: number
  search?: string
  sort?: DeckSort
  order?: SortOrder
}

export interface QuizQuestion {
  cardIndex: number
  question: string
  options: string[]
  correctOption: number
}

export interface Quiz {
  questions: QuizQuestion[]
}

export interface ApiErrorBody {
  statusCode: number
  error: string
  message: string | string[]
  path?: string
  requestId?: string
}
