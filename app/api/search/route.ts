import type { NextRequest } from 'next/server'
import { ApiError, api } from '@/lib/api'
import { getCurrentUser } from '@/lib/tickets'
import type { TicketPage } from '@/lib/types'

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
}

export async function GET(request: NextRequest) {
  // Derive authorized team exclusively from the authenticated user (/me).
  // Any team/teamId parameter supplied by the client is ignored.
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim()
  if (!q) {
    return Response.json({ items: [], nextCursor: null }, { headers: NO_STORE_HEADERS })
  }

  try {
    const [user, data] = await Promise.all([
      getCurrentUser(),
      api<TicketPage>(`/tickets?q=${encodeURIComponent(q)}&limit=5`, {
        cache: 'no-store',
      }),
    ])

    const items = data.items.filter((ticket) => ticket.team === user.team)
    return Response.json({ ...data, items }, { headers: NO_STORE_HEADERS })
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      )
    }
    return Response.json(
      { error: 'internal_error', message: 'Failed to search tickets.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
