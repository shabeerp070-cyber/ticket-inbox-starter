// Server-only helper for talking to the external ticket API.
// Used only by Server Components, Server Actions, and Route Handlers.

import { getAccessToken } from './session'

export { STATUS_OPTIONS, statusLabel } from './statuses'

const API_URL = process.env.API_URL ?? 'http://localhost:4000'

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

type ApiOptions = RequestInit & {
  auth?: boolean
  token?: string
}

export async function api<T>(path: string, init: ApiOptions = {}): Promise<T> {
  if (typeof window !== 'undefined') {
    throw new Error('lib/api.ts is server-only and cannot be used in client components.')
  }

  const { auth = true, token: explicitToken, headers: initHeaders, ...rest } = init
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...(initHeaders as Record<string, string> | undefined),
  }

  if (auth) {
    const token = explicitToken ?? (await getAccessToken())
    if (!token) {
      throw new ApiError(401, 'missing_token', 'Authentication required.')
    }
    headers.authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, body.error ?? 'unknown', body.message ?? res.statusText)
  }
  if (res.status === 204) {
    return undefined as T
  }
  return res.json() as Promise<T>
}
