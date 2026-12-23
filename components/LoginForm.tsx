'use client'

import { useActionState, useState } from 'react'
import { loginAction, type LoginState } from '@/app/login/actions'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INITIAL_STATE: LoginState = { error: null, email: '' }

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_STATE)
  const [clientError, setClientError] = useState<string | null>(null)
  const [email, setEmail] = useState(state.email)

  const error = clientError ?? state.error

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (pending) {
      e.preventDefault()
      return
    }

    const formData = new FormData(e.currentTarget)
    const enteredEmail = String(formData.get('email') ?? '').trim()
    const enteredPassword = String(formData.get('password') ?? '')

    if (!enteredEmail || !enteredPassword) {
      e.preventDefault()
      setClientError('Email and password are required.')
      return
    }

    if (!EMAIL_RE.test(enteredEmail)) {
      e.preventDefault()
      setClientError('Please enter a valid email address.')
      return
    }

    setClientError(null)
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      style={{ display: 'grid', gap: 14 }}
    >
      {next && <input type="hidden" name="next" value={next} />}

      {error && (
        <div
          role="alert"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #f0c2c2',
            background: '#fdf2f2',
            color: '#9b1c1c',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
        <span>Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@acme.test"
          required
          disabled={pending}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (clientError) setClientError(null)
          }}
        />
      </label>

      <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
        <span>Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          disabled={pending}
          onChange={() => {
            if (clientError) setClientError(null)
          }}
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        style={{
          marginTop: 4,
          background: 'var(--accent)',
          color: '#fff',
          borderColor: 'var(--accent)',
          fontWeight: 600,
          padding: '8px 12px',
          opacity: pending ? 0.7 : 1,
        }}
      >
        {pending ? 'Logging in…' : 'Login'}
      </button>
    </form>
  )
}
