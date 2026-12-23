import { NextResponse } from 'next/server'
import { ApiError, api } from '@/lib/api'
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  accessCookieOptions,
  getAccessToken,
  getRefreshToken,
  isJwtExpiringSoon,
  refreshCookieOptions,
  refreshTokensOnce,
  type TokenPair,
} from '@/lib/session'

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
}

function attachCookies(res: NextResponse, tokens: TokenPair) {
  res.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, accessCookieOptions(tokens.expiresIn))
  res.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, refreshCookieOptions())
}

function clearCookies(res: NextResponse) {
  res.cookies.delete(ACCESS_TOKEN_COOKIE)
  res.cookies.delete(REFRESH_TOKEN_COOKIE)
}

/**
 * Executes an authenticated server-side Route Handler operation using HttpOnly cookies.
 * Proactively refreshes expiring access tokens and retries once on 401 token_expired
 * using single-flight refreshTokensOnce so concurrent requests never reuse a token.
 */
export async function withAuthenticatedApi<T>(
  operation: (accessToken: string) => Promise<T>,
): Promise<NextResponse> {
  let accessToken = await getAccessToken()
  const refreshToken = await getRefreshToken()
  let rotatedTokens: TokenPair | null = null

  if ((!accessToken || isJwtExpiringSoon(accessToken, 10)) && refreshToken) {
    rotatedTokens = await refreshTokensOnce(refreshToken)
    if (!rotatedTokens) {
      const res = NextResponse.json(
        { error: 'session_expired', message: 'Session expired. Please log in again.' },
        { status: 401, headers: NO_STORE_HEADERS },
      )
      clearCookies(res)
      return res
    }
    accessToken = rotatedTokens.accessToken
  }

  if (!accessToken) {
    return NextResponse.json(
      { error: 'missing_token', message: 'Authentication required.' },
      { status: 401, headers: NO_STORE_HEADERS },
    )
  }

  try {
    const result = await operation(accessToken)
    const res = NextResponse.json(result, { headers: NO_STORE_HEADERS })
    if (rotatedTokens) attachCookies(res, rotatedTokens)
    return res
  } catch (err) {
    if (
      err instanceof ApiError &&
      err.status === 401 &&
      refreshToken &&
      !rotatedTokens
    ) {
      const refreshed = await refreshTokensOnce(refreshToken)
      if (!refreshed) {
        const res = NextResponse.json(
          { error: 'session_expired', message: 'Session expired. Please log in again.' },
          { status: 401, headers: NO_STORE_HEADERS },
        )
        clearCookies(res)
        return res
      }

      try {
        const retryResult = await operation(refreshed.accessToken)
        const res = NextResponse.json(retryResult, { headers: NO_STORE_HEADERS })
        attachCookies(res, refreshed)
        return res
      } catch (retryErr) {
        if (retryErr instanceof ApiError) {
          const res = NextResponse.json(
            { error: retryErr.code, message: retryErr.message },
            { status: retryErr.status, headers: NO_STORE_HEADERS },
          )
          attachCookies(res, refreshed)
          return res
        }
        return NextResponse.json(
          { error: 'internal_error', message: 'Request failed.' },
          { status: 500, headers: NO_STORE_HEADERS },
        )
      }
    }

    if (err instanceof ApiError) {
      const res = NextResponse.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      )
      if (err.status === 401) clearCookies(res)
      else if (rotatedTokens) attachCookies(res, rotatedTokens)
      return res
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'Request failed.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}

export function fetchWithToken<T>(path: string, token: string, init: RequestInit = {}) {
  return api<T>(path, { ...init, token, cache: 'no-store' })
}
