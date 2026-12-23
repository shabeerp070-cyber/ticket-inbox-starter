'use client'

import { useFormStatus } from 'react-dom'

export function LogoutButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      style={{ width: '100%', opacity: pending ? 0.7 : 1 }}
    >
      {pending ? 'Logging out…' : 'Log out'}
    </button>
  )
}
