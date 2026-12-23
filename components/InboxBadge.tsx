'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const POLL_INTERVAL_MS = 15_000

// Shows how many open tickets the signed-in user's team has. Refreshes every 15 seconds.
export function InboxBadge() {
  const pathname = usePathname()
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    if (pathname === '/login') {
      setOpen(null)
      return
    }

    let active = true
    let inFlight: AbortController | null = null
    let timer: number | null = null

    function stopPolling() {
      if (timer !== null) {
        window.clearInterval(timer)
        timer = null
      }
    }

    async function load() {
      if (inFlight) return
      const controller = new AbortController()
      inFlight = controller

      try {
        const res = await fetch('/api/inbox-count', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            if (active && !controller.signal.aborted) {
              setOpen(null)
              stopPolling()
            }
          }
          return
        }
        const data = await res.json()
        if (active && !controller.signal.aborted && typeof data?.open === 'number') {
          setOpen(data.open)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        // Keep last valid count on transient network errors (or '–' if never loaded).
      } finally {
        if (inFlight === controller) {
          inFlight = null
        }
      }
    }

    void load()
    timer = window.setInterval(() => {
      void load()
    }, POLL_INTERVAL_MS)

    return () => {
      active = false
      stopPolling()
      inFlight?.abort()
    }
  }, [pathname])

  return (
    <span className="pill" aria-label={open === null ? 'Open tickets loading' : `${open} open tickets`}>
      {open ?? '–'}
    </span>
  )
}
