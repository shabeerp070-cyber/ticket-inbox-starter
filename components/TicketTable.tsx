'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { updateStatus } from '@/app/tickets/actions'
import type { Ticket, TicketStatus } from '@/lib/types'
import { StatusSelect } from './StatusSelect'
import { StatusPill } from './StatusPill'

type Density = 'comfortable' | 'compact'
type StatusOverride = { base: TicketStatus; next: TicketStatus }

const DENSITY_STORAGE_KEY = 'density'

export function TicketTable({
  tickets,
  canChangeStatus = false,
}: {
  tickets: Ticket[]
  canChangeStatus?: boolean
}) {
  // Start with a deterministic default so SSR and initial hydration match.
  const [density, setDensity] = useState<Density>('comfortable')
  const [statusOverrides, setStatusOverrides] = useState<Record<number, StatusOverride>>({})
  const [pendingIds, setPendingIds] = useState<Record<number, boolean>>({})
  const [statusError, setStatusError] = useState<string | null>(null)
  const pendingRef = useRef<Set<number>>(new Set())

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DENSITY_STORAGE_KEY)
      if (saved === 'compact' || saved === 'comfortable') {
        setDensity(saved)
      }
    } catch {
      // Ignore storage access errors (e.g. restricted browsing contexts).
    }
  }, [])

  function toggle() {
    const next: Density = density === 'compact' ? 'comfortable' : 'compact'
    setDensity(next)
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, next)
    } catch {
      // Ignore storage access errors.
    }
  }

  function getDisplayStatus(ticket: Ticket): TicketStatus {
    const override = statusOverrides[ticket.id]
    return override && override.base === ticket.status ? override.next : ticket.status
  }

  function restoreStatus(id: number, serverStatus: TicketStatus, previous: TicketStatus) {
    setStatusOverrides((prev) => {
      if (previous === serverStatus) {
        if (!(id in prev)) return prev
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: { base: serverStatus, next: previous } }
    })
  }

  async function handleStatusChange(ticket: Ticket, next: TicketStatus) {
    if (!canChangeStatus) return
    const current = getDisplayStatus(ticket)
    if (pendingRef.current.has(ticket.id) || next === current) return

    pendingRef.current.add(ticket.id)
    setPendingIds((prev) => ({ ...prev, [ticket.id]: true }))
    setStatusError(null)
    setStatusOverrides((prev) => ({
      ...prev,
      [ticket.id]: { base: ticket.status, next },
    }))

    try {
      const result = await updateStatus(ticket.id, next)
      if (!result.ok) {
        restoreStatus(ticket.id, ticket.status, current)
        setStatusError(`Ticket #${ticket.id}: ${result.error} Reverted to previous status.`)
        return
      }
      setStatusOverrides((prev) => ({
        ...prev,
        [ticket.id]: { base: ticket.status, next: result.status },
      }))
    } catch {
      restoreStatus(ticket.id, ticket.status, current)
      setStatusError(
        `Ticket #${ticket.id}: Failed to update status. Please try again. Reverted to previous status.`,
      )
    } finally {
      pendingRef.current.delete(ticket.id)
      setPendingIds((prev) => {
        if (!(ticket.id in prev)) return prev
        const updated = { ...prev }
        delete updated[ticket.id]
        return updated
      })
    }
  }

  return (
    <div className="card">
      <div className="toolbar" style={{ padding: 12, justifyContent: 'space-between' }}>
        <span className="muted">{tickets.length} tickets</span>
        <button onClick={toggle}>{density === 'compact' ? 'Comfortable view' : 'Compact view'}</button>
      </div>
      {statusError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            margin: '0 12px 12px',
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #f0c2c2',
            background: '#fdf2f2',
            color: '#9b1c1c',
            fontSize: 13,
          }}
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            style={{ padding: '2px 8px', fontSize: 12 }}
          >
            Dismiss
          </button>
        </div>
      )}
      <table className={density}>
        <thead>
          <tr>
            <th>#</th>
            <th>Title</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Status</th>
            {canChangeStatus && <th>Change</th>}
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => {
            const displayStatus = getDisplayStatus(t)
            return (
              <tr key={t.id}>
                <td className="muted">{t.id}</td>
                <td><Link href={`/tickets/${t.id}`}>{t.title}</Link></td>
                <td>{t.category.name}</td>
                <td>{t.priority}</td>
                <td><StatusPill status={displayStatus} /></td>
                {canChangeStatus && (
                  <td>
                    <StatusSelect
                      status={displayStatus}
                      disabled={Boolean(pendingIds[t.id])}
                      onChange={(next) => void handleStatusChange(t, next)}
                    />
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
