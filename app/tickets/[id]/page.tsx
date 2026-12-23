import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { ApiError } from '@/lib/api'
import { getTicket, parseTicketId } from '@/lib/tickets'

// TODO(Part C): full ticket detail page (loading/error retry/status/related tickets).
export default function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <p><Link href="/tickets">← All tickets</Link></p>
      <Suspense fallback={null}>
        <TicketId params={params} />
      </Suspense>
    </>
  )
}

async function TicketId({ params }: { params: Promise<{ id: string }> }) {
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
    throw err
  }

  return <h1>Ticket #{ticket.id} — {ticket.title}</h1>
}
