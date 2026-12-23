import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { fetchWithToken, withAuthenticatedApi } from '@/lib/route-auth'
import type { TicketPage, User } from '@/lib/types'

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
}

export async function GET(request: NextRequest) {
  // Derive authorized team exclusively from the authenticated user (/me).
  // Any team/teamId parameter supplied by the client is ignored.
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim()
  if (!q) {
    return NextResponse.json({ items: [], nextCursor: null }, { headers: NO_STORE_HEADERS })
  }

  return withAuthenticatedApi(async (accessToken) => {
    const [user, data] = await Promise.all([
      fetchWithToken<User>('/me', accessToken),
      fetchWithToken<TicketPage>(`/tickets?q=${encodeURIComponent(q)}&limit=5`, accessToken),
    ])
    const items = data.items.filter((ticket) => ticket.team === user.team)
    return { ...data, items }
  })
}
