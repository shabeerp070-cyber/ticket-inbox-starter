import { ApiError, STATUS_OPTIONS, api } from './api'
import type { Category, TicketDetail, TicketPage, TicketSummary, User } from './types'

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

export function parseTicketId(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null
  }
  if (!/^\d+$/.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function getCurrentUser(): Promise<User> {
  return api<User>('/me', { cache: 'no-store' })
}

export async function getTickets(filters: { status?: string; q?: string } = {}) {
  const params = new URLSearchParams()
  if (filters.status && VALID_STATUSES.has(filters.status)) {
    params.set('status', filters.status)
  }
  const q = filters.q?.trim()
  if (q) params.set('q', q)

  const query = params.toString()
  const path = query ? `/tickets?${query}` : '/tickets'

  // Never cache ticket listings globally across users/teams.
  const [user, page] = await Promise.all([
    getCurrentUser(),
    api<TicketPage>(path, { cache: 'no-store' }),
  ])

  return {
    ...page,
    items: page.items.filter((t) => t.team === user.team),
  }
}

export async function getTicket(id: number) {
  const validId = parseTicketId(id)
  if (validId === null) {
    throw new ApiError(404, 'not_found', 'Ticket not found.')
  }

  // Never cache ticket details globally across users/teams.
  const [user, ticket] = await Promise.all([
    getCurrentUser(),
    api<TicketDetail>(`/tickets/${validId}`, { cache: 'no-store' }),
  ])

  if (ticket.team !== user.team) {
    throw new ApiError(404, 'not_found', 'Ticket not found.')
  }

  return ticket
}

export async function getRelatedTickets(id: number): Promise<TicketSummary[]> {
  const validId = parseTicketId(id)
  if (validId === null) {
    throw new ApiError(404, 'not_found', 'Ticket not found.')
  }

  const data = await api<{ items: TicketSummary[] }>(`/tickets/${validId}/related`, {
    cache: 'no-store',
  })
  return Array.isArray(data?.items) ? data.items : []
}

export async function getCategories() {
  return api<{ items: Category[] }>('/meta/categories', { auth: false })
}
