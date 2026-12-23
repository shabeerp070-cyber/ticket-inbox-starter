import Link from 'next/link'

export default function TicketDetailLoading() {
  return (
    <>
      <p><Link href="/tickets">← All tickets</Link></p>
      <div className="card" style={{ padding: 24 }}>
        <p className="muted" style={{ margin: 0 }}>Loading ticket details…</p>
      </div>
    </>
  )
}
