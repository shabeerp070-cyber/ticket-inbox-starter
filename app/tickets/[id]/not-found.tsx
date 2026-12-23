import Link from 'next/link'

export default function TicketNotFound() {
  return (
    <>
      <p><Link href="/tickets">← All tickets</Link></p>
      <div className="card" style={{ padding: 24, display: 'grid', gap: 10, maxWidth: 520 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Ticket not found</h1>
        <p className="muted" style={{ margin: 0 }}>
          This ticket does not exist or you do not have access to it.
        </p>
        <p style={{ margin: '4px 0 0' }}>
          <Link href="/tickets">Back to all tickets</Link>
        </p>
      </div>
    </>
  )
}
