import { io } from 'next/cache'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { ApiError } from '@/lib/api'
import { getRelatedTickets, getTicket, parseTicketId } from '@/lib/tickets'
import { StatusPill } from '@/components/StatusPill'
import { TicketLoadError } from '@/components/TicketLoadError'

export default function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <p><Link href="/tickets">← All tickets</Link></p>
      <Suspense
        fallback={
          <div className="card" style={{ padding: 24 }}>
            <p className="muted" style={{ margin: 0 }}>Loading ticket details…</p>
          </div>
        }
      >
        <TicketDetailContent params={params} />
      </Suspense>
    </>
  )
}

async function TicketDetailContent({ params }: { params: Promise<{ id: string }> }) {
  await io()
  const { id } = await params
  const ticketId = parseTicketId(id)
  if (ticketId === null) {
    notFound()
  }

  let ticket
  try {
    ticket = await getTicket(ticketId)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect(`/login?next=${encodeURIComponent(`/tickets/${ticketId}`)}`)
    }
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
      notFound()
    }
    if (err instanceof ApiError) {
      return <TicketLoadError title="Could not load ticket" />
    }
    // Rethrow unexpected non-API errors to app/tickets/[id]/error.tsx
    throw err
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <article className="card" style={{ padding: 24, display: 'grid', gap: 16 }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <span className="muted">Ticket #{ticket.id}</span>
          <h1 style={{ margin: 0, fontSize: 24 }}>{ticket.title}</h1>
        </div>

        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 16,
            margin: 0,
            padding: '14px 0',
            borderTop: '1px solid var(--line)',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <div style={{ display: 'grid', gap: 4 }}>
            <dt className="muted" style={{ fontSize: 12, textTransform: 'uppercase' }}>Status</dt>
            <dd style={{ margin: 0 }}><StatusPill status={ticket.status} /></dd>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            <dt className="muted" style={{ fontSize: 12, textTransform: 'uppercase' }}>Priority</dt>
            <dd style={{ margin: 0, textTransform: 'capitalize' }}>{ticket.priority}</dd>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            <dt className="muted" style={{ fontSize: 12, textTransform: 'uppercase' }}>Category</dt>
            <dd style={{ margin: 0 }}>{ticket.category.name}</dd>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            <dt className="muted" style={{ fontSize: 12, textTransform: 'uppercase' }}>Assignee</dt>
            <dd style={{ margin: 0 }}>{ticket.assignee?.name ?? 'Unassigned'}</dd>
          </div>
        </dl>

        <section style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 14, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em' }}>
            Description
          </h2>
          <p style={{ margin: 0, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {ticket.description}
          </p>
        </section>
      </article>

      <section className="card" style={{ padding: 20, display: 'grid', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Related tickets</h2>
        <Suspense fallback={<p className="muted" style={{ margin: 0 }}>Loading related tickets…</p>}>
          <RelatedTickets ticketId={ticket.id} />
        </Suspense>
      </section>
    </div>
  )
}

async function RelatedTickets({ ticketId }: { ticketId: number }) {
  let related
  try {
    related = await getRelatedTickets(ticketId)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect(`/login?next=${encodeURIComponent(`/tickets/${ticketId}`)}`)
    }
    return (
      <p className="muted" style={{ margin: 0 }}>
        Could not load related tickets right now.
      </p>
    )
  }

  if (related.length === 0) {
    return <p className="muted" style={{ margin: 0 }}>No related tickets.</p>
  }

  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
      {related.map((item) => (
        <li
          key={item.id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Link href={`/tickets/${item.id}`}>
            #{item.id} — {item.title}
          </Link>
          <StatusPill status={item.status} />
        </li>
      ))}
    </ul>
  )
}
