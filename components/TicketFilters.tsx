'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { STATUS_OPTIONS } from '@/lib/statuses'

const DEBOUNCE_MS = 350
const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

function buildFilterUrl(pathname: string, status: string, q: string): string {
  const params = new URLSearchParams()
  if (status && VALID_STATUSES.has(status)) {
    params.set('status', status)
  }
  const trimmed = q.trim()
  if (trimmed) {
    params.set('q', trimmed)
  }
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

export function TicketFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const rawStatus = searchParams.get('status') ?? ''
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : ''
  const urlQ = searchParams.get('q') ?? ''

  const [query, setQuery] = useState(urlQ)
  const timerRef = useRef<number | null>(null)

  // Keep the search input in sync when the URL changes (e.g. Back/Forward navigation).
  useEffect(() => {
    setQuery(urlQ)
  }, [urlQ])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  function clearPendingTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function navigateWithFilters(nextStatus: string, nextQ: string) {
    const currentQuery = searchParams.toString()
    const currentUrl = currentQuery ? `${pathname}?${currentQuery}` : pathname
    const targetUrl = buildFilterUrl(pathname, nextStatus, nextQ)
    if (targetUrl === currentUrl) return
    startTransition(() => {
      router.push(targetUrl)
    })
  }

  function handleStatusChange(nextStatus: string) {
    clearPendingTimer()
    navigateWithFilters(nextStatus, query)
  }

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue)
    clearPendingTimer()
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      navigateWithFilters(status, nextValue)
    }, DEBOUNCE_MS)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      clearPendingTimer()
      navigateWithFilters(status, query)
    }
  }

  return (
    <div className="toolbar" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
      <label className="muted" htmlFor="ticket-status-filter">
        Status
      </label>
      <select
        id="ticket-status-filter"
        value={status}
        onChange={(e) => handleStatusChange(e.target.value)}
      >
        <option value="">All</option>
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <input
        type="search"
        aria-label="Filter tickets by title"
        placeholder="Filter tickets…"
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{ width: 240 }}
      />
      {isPending && <span className="muted">Updating…</span>}
    </div>
  )
}
