'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function SignOutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function handleSignOut() {
    setPending(true)
    setError(false)

    try {
      const result = await authClient.signOut()
      if (result.error) {
        setError(true)
        return
      }
      router.replace('/sign-in')
      router.refresh()
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      {error && <span role="alert" className="text-xs text-[#fb6471]">Sign out failed</span>}
      <button type="button" className="outline-btn" onClick={handleSignOut} disabled={pending}>
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
    </span>
  )
}
