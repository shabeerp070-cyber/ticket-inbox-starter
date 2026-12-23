import { statusLabel } from '@/lib/statuses'
import type { TicketStatus } from '@/lib/types'

export function StatusPill({ status }: { status: TicketStatus }) {
  return <span className="pill" data-status={status}>{statusLabel(status)}</span>
}
