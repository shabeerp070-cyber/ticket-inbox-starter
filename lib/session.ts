import { cookies } from 'next/headers'

if (typeof window !== 'undefined') {
  throw new Error('lib/session.ts is server-only and must not be imported in client components.')
}

export const ACCESS_TOKEN_COOKIE = 'ti_access_token'
export const REFRESH_TOKEN_COOKIE = 'ti_refresh_token'

const IS_PROD = process.env.NODE_ENV === 'production'
const REFRESH_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days
const RECENT_REFRESH_TTL_MS = 10_000

export type TokenPair = {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}

const inflightRefreshes = new Map<string, Promise<TokenPair | null>>()
const recentRefreshes = new Map<string, { tokens: TokenPair; expiresAt: number }>()

export function accessCookieOptions(maxAge = 60) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: IS_PROD,
    maxAge: Math.max(1, maxAge),
  }
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: IS_PROD,
    maxAge: REFRESH_MAX_AGE_SECONDS,
  }
}

export async function getAccessToken(): Promise<string | undefined> {
  const store = await cookies()
  return store.get(ACCESS_TOKEN_COOKIE)?.value
}

export async function getRefreshToken(): Promise<string | undefined> {
  const store = await cookies()
  return store.get(REFRESH_TOKEN_COOKIE)?.value
}

export async function setSessionCookies(tokens: TokenPair): Promise<void> {
  const store = await cookies()
  store.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, accessCookieOptions(tokens.expiresIn))
  store.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, refreshCookieOptions())
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies()
  store.delete(ACCESS_TOKEN_COOKIE)
  store.delete(REFRESH_TOKEN_COOKIE)
}

export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '/tickets'
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/tickets'
  }
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return '/tickets'
  try {
    const parsed = new URL(trimmed, 'http://localhost')
    if (parsed.origin !== 'http://localhost') return '/tickets'
    if (parsed.pathname === '/login' || parsed.pathname.startsWith('/login/')) {
      return '/tickets'
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return '/tickets'
  }
}

export async function verifyAccessToken(token: string): Promise<boolean> {
  if (!token) return false
  const apiUrl = process.env.API_URL ?? 'http://localhost:4000'
  try {
    const res = await fetch(`${apiUrl}/me`, {
      method: 'GET',
      headers: {
        authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    })
    return res.ok
  } catch {
    return false
  }
}

export function isJwtExpiringSoon(token: string, skewSeconds = 10): boolean {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return true
    const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
    const payload = JSON.parse(payloadJson) as { exp?: number }
    if (typeof payload.exp !== 'number') return true
    const nowSeconds = Math.floor(Date.now() / 1000)
    return payload.exp <= nowSeconds + skewSeconds
  } catch {
    return true
  }
}

function pruneRecentRefreshes() {
  const now = Date.now()
  for (const [key, entry] of recentRefreshes) {
    if (entry.expiresAt <= now) {
      recentRefreshes.delete(key)
    }
  }
}

export function forgetRefreshToken(refreshToken: string) {
  recentRefreshes.delete(refreshToken)
  for (const [oldToken, entry] of recentRefreshes) {
    if (entry.tokens.refreshToken === refreshToken) {
      recentRefreshes.delete(oldToken)
    }
  }
}

/**
 * Single-flight refresh for single-use rotating refresh tokens.
 * Prevents concurrent expired requests from sending the same refresh token twice.
 */
export async function refreshTokensOnce(refreshToken: string): Promise<TokenPair | null> {
  pruneRecentRefreshes()

  const recent = recentRefreshes.get(refreshToken)
  if (recent && recent.expiresAt > Date.now()) {
    return recent.tokens
  }

  const inflight = inflightRefreshes.get(refreshToken)
  if (inflight) {
    return inflight
  }

  const apiUrl = process.env.API_URL ?? 'http://localhost:4000'
  const promise = (async (): Promise<TokenPair | null> => {
    try {
      const res = await fetch(`${apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      })
      if (!res.ok) return null
      const data = (await res.json()) as TokenPair
      if (!data?.accessToken || !data?.refreshToken) return null
      recentRefreshes.set(refreshToken, {
        tokens: data,
        expiresAt: Date.now() + RECENT_REFRESH_TTL_MS,
      })
      return data
    } catch {
      return null
    } finally {
      inflightRefreshes.delete(refreshToken)
    }
  })()

  inflightRefreshes.set(refreshToken, promise)
  return promise
}
