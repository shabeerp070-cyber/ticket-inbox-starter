'use client'

import { STATUS_OPTIONS } from '@/lib/statuses'
import type { TicketStatus } from '@/lib/types'

export function StatusSelect({
  status,
  disabled = false,
  onChange,
}: {
  status: TicketStatus
  disabled?: boolean
  onChange: (next: TicketStatus) => void
}) {
  return (
    <select
      aria-label="Change ticket status"
      value={status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as TicketStatus)}
    >
      {STATUS_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}
