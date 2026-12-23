import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { ApiError } from '@/lib/api'
import { STATUS_OPTIONS } from '@/lib/statuses'
import { getCurrentUser, getTickets } from '@/lib/tickets'
import { SearchBox } from '@/components/SearchBox'
import { TicketFilters } from '@/components/TicketFilters'
import { TicketLoadError } from '@/components/TicketLoadError'
import { TicketTable } from '@/components/TicketTable'

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

export default function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <>
      <div className="topbar">
        <h1>Tickets</h1>
        <SearchBox />
      </div>
      <Suspense fallback={null}>
        <TicketFilters />
      </Suspense>
      <Suspense fallback={<p className="muted">Loading tickets…</p>}>
        <TicketList searchParams={searchParams} />
      </Suspense>
    </>
  )
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value[0]
  return undefined
}

function buildTicketsPath(params: Record<string, string | string[] | undefined>): string {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) qs.append(key, item)
    } else if (typeof value === 'string') {
      qs.set(key, value)
    }
  }
  const query = qs.toString()
  return query ? `/tickets?${query}` : '/tickets'
}

async function TicketList({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await io()
  const resolvedParams = await searchParams
  const rawStatus = getSingleParam(resolvedParams.status)
  const status = rawStatus && VALID_STATUSES.has(rawStatus) ? rawStatus : undefined
  const rawQ = getSingleParam(resolvedParams.q)?.trim()
  const q = rawQ ? rawQ : undefined

  let user
  let page
  try {
    ;[user, page] = await Promise.all([
      getCurrentUser(),
      getTickets({ status, q }),
    ])
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      const next = buildTicketsPath(resolvedParams)
      redirect(`/login?next=${encodeURIComponent(next)}`)
    }
    if (err instanceof ApiError) {
      return <TicketLoadError />
    }
    throw err
  }
  return <TicketTable tickets={page.items} canChangeStatus={user.role === 'agent'} />
}
