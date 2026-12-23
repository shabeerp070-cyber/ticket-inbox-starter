'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { Ticket } from '@/lib/types'

const DEBOUNCE_MS = 300

export function SearchBox() {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  const trimmed = q.trim()

  useEffect(() => {
    if (!trimmed) {
      setResults([])
      setLoading(false)
      setError(null)
      setHasSearched(false)
      return
    }

    let active = true
    const controller = new AbortController()

    setLoading(true)
    setError(null)
    setHasSearched(false)
    setResults([])

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        })
        if (!res.ok) {
          throw new Error(`Search request failed (${res.status})`)
        }
        const data = await res.json()
        if (!active || controller.signal.aborted) return
        setResults(Array.isArray(data?.items) ? data.items : [])
        setHasSearched(true)
      } catch (err) {
        if (!active || controller.signal.aborted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setResults([])
        setError('Could not load search results. Please try again.')
        setHasSearched(false)
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, DEBOUNCE_MS)

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value
    setQ(next)
    if (!next.trim()) {
      setResults([])
      setLoading(false)
      setError(null)
      setHasSearched(false)
    }
  }

  const showDropdown =
    Boolean(trimmed) && (loading || Boolean(error) || hasSearched || results.length > 0)

  return (
    <div className="search">
      <input
        value={q}
        onChange={handleChange}
        placeholder="Quick search…"
      />
      {showDropdown && (
        <ul className="results card">
          {loading && <li className="muted">Searching…</li>}
          {!loading && error && <li className="muted">{error}</li>}
          {!loading && !error && results.length === 0 && hasSearched && (
            <li className="muted">No tickets found</li>
          )}
          {!loading &&
            !error &&
            results.map((t) => (
              <li key={t.id}>
                <Link href={`/tickets/${t.id}`}>{t.title}</Link>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}
