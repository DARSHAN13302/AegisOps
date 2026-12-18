'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setMessage('')
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim().toLowerCase(),
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (result.error) {
        setError('We could not send the reset email. Please try again later or contact the workspace administrator.')
        return
      }
      setSent(true)
      setMessage('If an account exists for this email, a password-reset link has been sent. Check your inbox and spam folder.')
    } catch {
      setError('The password-reset service is unavailable. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#080f1c] px-4 py-12 text-[#e5edf7]">
      <section className="w-full max-w-md rounded-2xl border border-[#243248] bg-[#101b2d] p-7 shadow-2xl shadow-black/25 sm:p-9">
        <Link href="/sign-in" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#e5edf7]">
          <span className="grid size-8 place-items-center rounded-lg bg-[#20c9b2] text-[#05211f]">A</span>AegisOps
        </Link>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#20c9b2]">Account recovery</p>
        <h1 className="text-2xl font-semibold tracking-tight">Forgot your password?</h1>
        <p className="mt-2 text-sm leading-6 text-[#9aa9bb]">Enter the email address associated with your AegisOps account. We will send a secure, time-limited reset link.</p>
        <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
          <label htmlFor="email" className="text-sm font-medium">Email address</label>
          <input id="email" type="email" autoComplete="email" required maxLength={254} value={email}
            onChange={event => setEmail(event.target.value)}
            className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20" />
          {message && <p role="status" className="rounded-lg border border-[#20c9b2]/30 bg-[#20c9b2]/10 px-3 py-2 text-sm text-[#83e6d9]">{message}</p>}
          {error && <p role="alert" className="rounded-lg border border-[#fb6471]/30 bg-[#fb6471]/10 px-3 py-2 text-sm text-[#ff9aa3]">{error}</p>}
          {!sent && <button type="submit" disabled={pending} className="mt-2 h-11 rounded-lg bg-[#20c9b2] px-4 text-sm font-semibold text-[#05211f] disabled:opacity-60">{pending ? 'Sending…' : 'Send reset link'}</button>}
        </form>
        <p className="mt-6 text-center text-sm text-[#9aa9bb]"><Link href="/sign-in" className="font-medium text-[#48d8c6] hover:underline">Back to sign in</Link></p>
      </section>
    </main>
  )
}
