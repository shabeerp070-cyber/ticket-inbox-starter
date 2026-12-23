import type { TicketStatus } from './types'

export const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

export function statusLabel(status: TicketStatus) {
  return STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status
}
