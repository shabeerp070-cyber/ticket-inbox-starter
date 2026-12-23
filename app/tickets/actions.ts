'use server'

import { updateTag } from 'next/cache'
import { ApiError, STATUS_OPTIONS, api } from '@/lib/api'
import { getCurrentUser, parseTicketId } from '@/lib/tickets'
import type { TicketDetail, TicketStatus } from '@/lib/types'

export type UpdateStatusResult =
  | { ok: true; status: TicketStatus }
  | { ok: false; error: string }

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

export async function updateStatus(
  id: number,
  status: TicketStatus,
): Promise<UpdateStatusResult> {
  const validId = parseTicketId(id)
  if (validId === null) {
    return { ok: false, error: 'Ticket not found.' }
  }
  if (!VALID_STATUSES.has(status)) {
    return { ok: false, error: 'Invalid ticket status.' }
  }

  try {
    const user = await getCurrentUser()
    if (user.role !== 'agent') {
      return { ok: false, error: 'Viewers cannot change ticket status.' }
    }

    const updated = await api<TicketDetail>(`/tickets/${validId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })

    if (updated.team !== user.team) {
      return { ok: false, error: 'Ticket not found.' }
    }

    updateTag('tickets')
    return { ok: true, status: updated.status }
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        return { ok: false, error: 'Authentication required. Please log in again.' }
      }
      if (err.status === 403) {
        return { ok: false, error: 'You do not have permission to update this ticket.' }
      }
      if (err.status === 404) {
        return { ok: false, error: 'Ticket not found.' }
      }
      return {
        ok: false,
        error: err.message || 'Failed to update ticket status.',
      }
    }
    return {
      ok: false,
      error: 'Failed to update ticket status. Please try again.',
    }
  }
}
