import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  accessCookieOptions,
  isJwtExpiringSoon,
  refreshCookieOptions,
  refreshTokensOnce,
  safeNextPath,
  verifyAccessToken,
  type TokenPair,
} from '@/lib/session'

function buildUpdatedCookieHeader(
  request: NextRequest,
  updates: Record<string, string>,
): string {
  const cookieMap = new Map<string, string>()
  for (const c of request.cookies.getAll()) {
    cookieMap.set(c.name, c.value)
  }
  for (const [name, value] of Object.entries(updates)) {
    cookieMap.set(name, value)
  }
  return Array.from(cookieMap.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
}

function redirectToLogin(request: NextRequest, clearCookies = false) {
  const loginUrl = new URL('/login', request.url)
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`
  if (next && next !== '/' && !next.startsWith('/login')) {
    loginUrl.searchParams.set('next', next)
  }
  const res = NextResponse.redirect(loginUrl)
  if (clearCookies) {
    res.cookies.delete(ACCESS_TOKEN_COOKIE)
    res.cookies.delete(REFRESH_TOKEN_COOKIE)
  }
  return res
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function applySessionCookies(response: NextResponse, tokens: TokenPair) {
  response.cookies.set(
    ACCESS_TOKEN_COOKIE,
    tokens.accessToken,
    accessCookieOptions(tokens.expiresIn),
  )
  response.cookies.set(
    REFRESH_TOKEN_COOKIE,
    tokens.refreshToken,
    refreshCookieOptions(),
  )
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_TOKEN_COOKIE)
  response.cookies.delete(REFRESH_TOKEN_COOKIE)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isApiRoute = pathname.startsWith('/api/')
  const isLoginPage = pathname === '/login'

  // CSRF defense-in-depth for state-changing API requests.
  if (isApiRoute && STATE_CHANGING_METHODS.has(request.method) && !isSameOrigin(request)) {
    return NextResponse.json(
      { error: 'forbidden', message: 'Cross-origin request rejected.' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value

  // Verify access token server-side against /me — never trust cookie existence alone.
  if (accessToken && !isJwtExpiringSoon(accessToken, 10)) {
    const valid = await verifyAccessToken(accessToken)
    if (valid) {
      if (isLoginPage) {
        const dest = safeNextPath(request.nextUrl.searchParams.get('next'))
        return NextResponse.redirect(new URL(dest, request.url))
      }
      return NextResponse.next()
    }
  }

  // Try silent refresh if a refresh token is available.
  if (refreshToken) {
    const tokens = await refreshTokensOnce(refreshToken)
    if (tokens) {
      const valid = await verifyAccessToken(tokens.accessToken)
      if (valid) {
        if (isLoginPage) {
          const dest = safeNextPath(request.nextUrl.searchParams.get('next'))
          const res = NextResponse.redirect(new URL(dest, request.url))
          applySessionCookies(res, tokens)
          return res
        }

        const requestHeaders = new Headers(request.headers)
        requestHeaders.set(
          'cookie',
          buildUpdatedCookieHeader(request, {
            [ACCESS_TOKEN_COOKIE]: tokens.accessToken,
            [REFRESH_TOKEN_COOKIE]: tokens.refreshToken,
          }),
        )
        const res = NextResponse.next({
          request: { headers: requestHeaders },
        })
        applySessionCookies(res, tokens)
        return res
      }
    }

    // Refresh failed (revoked / expired / reused) — clear cookies.
    if (isLoginPage) {
      const res = NextResponse.next()
      clearAuthCookies(res)
      return res
    }
    if (isApiRoute) {
      const res = NextResponse.json(
        { error: 'session_expired', message: 'Session expired. Please log in again.' },
        { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
      )
      clearAuthCookies(res)
      return res
    }
    return redirectToLogin(request, true)
  }

  // Unauthenticated request.
  if (isLoginPage) {
    if (accessToken) {
      const res = NextResponse.next()
      clearAuthCookies(res)
      return res
    }
    return NextResponse.next()
  }
  if (isApiRoute) {
    return NextResponse.json(
      { error: 'missing_token', message: 'Authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
  return redirectToLogin(request, Boolean(accessToken))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
