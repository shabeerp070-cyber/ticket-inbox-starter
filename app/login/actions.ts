'use server'

import { redirect } from 'next/navigation'
import { ApiError, api } from '@/lib/api'
import {
  clearSessionCookies,
  forgetRefreshToken,
  getRefreshToken,
  safeNextPath,
  setSessionCookies,
  type TokenPair,
} from '@/lib/session'

export type LoginState = {
  error: string | null
  email: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const next = safeNextPath(String(formData.get('next') ?? ''))

  if (!email || !password) {
    return {
      error: 'Email and password are required.',
      email,
    }
  }

  if (!EMAIL_RE.test(email)) {
    return {
      error: 'Please enter a valid email address.',
      email,
    }
  }

  let tokens: TokenPair
  try {
    tokens = await api<TokenPair>('/auth/login', {
      method: 'POST',
      auth: false,
      cache: 'no-store',
      body: JSON.stringify({ email, password }),
    })
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        return {
          error: 'Invalid email or password.',
          email,
        }
      }
      if (err.status === 400) {
        return {
          error: err.message || 'Please enter a valid email and password.',
          email,
        }
      }
    }
    return {
      error: 'Unable to log in right now. Please try again.',
      email,
    }
  }

  if (!tokens?.accessToken || !tokens?.refreshToken) {
    return {
      error: 'Authentication failed. Please try again.',
      email,
    }
  }

  await setSessionCookies(tokens)
  redirect(next)
}

export async function logoutAction(): Promise<void> {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    forgetRefreshToken(refreshToken)
    try {
      await api<void>('/auth/logout', {
        method: 'POST',
        auth: false,
        cache: 'no-store',
        body: JSON.stringify({ refreshToken }),
      })
    } catch (err) {
      // Always clear local cookies even if the upstream logout request fails.
      // Never log token values.
      console.error(
        'Upstream logout request failed:',
        err instanceof ApiError ? `HTTP ${err.status} (${err.code})` : 'network_error',
      )
    }
  }

  await clearSessionCookies()
  redirect('/login')
}
