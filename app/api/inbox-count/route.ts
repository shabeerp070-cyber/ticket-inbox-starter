import { fetchWithToken, withAuthenticatedApi } from '@/lib/route-auth'
import type { User } from '@/lib/types'

type InboxCountResponse = {
  open: number
  at: string
}

export async function GET() {
  // Authenticate server-side via /me and fetch the team-scoped open ticket count.
  // Single-flight token refresh ensures expired 60s access tokens refresh safely.
  return withAuthenticatedApi(async (accessToken) => {
    const [, data] = await Promise.all([
      fetchWithToken<User>('/me', accessToken),
      fetchWithToken<InboxCountResponse>('/tickets/inbox-count', accessToken),
    ])
    return { open: data.open, at: data.at }
  })
}
