import { ApiError, api } from '@/lib/api'
import { getCurrentUser } from '@/lib/tickets'

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
}

type InboxCountResponse = {
  open: number
  at: string
}

export async function GET() {
  try {
    // Authenticate server-side via /me and fetch the team-scoped open ticket count.
    // The external API derives the team from the Bearer token and ignores untrusted inputs.
    const [, data] = await Promise.all([
      getCurrentUser(),
      api<InboxCountResponse>('/tickets/inbox-count', { cache: 'no-store' }),
    ])

    return Response.json(
      { open: data.open, at: data.at },
      { headers: NO_STORE_HEADERS },
    )
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      )
    }
    return Response.json(
      { error: 'internal_error', message: 'Failed to load open ticket count.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
