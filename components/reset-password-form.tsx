'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'

export function ResetPasswordForm({ token, invalid }: { token?: string; invalid?: boolean }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!token || invalid) {
      setError('This reset link is missing, invalid, or expired. Request a new one.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setPending(true)
    try {
      const result = await authClient.resetPassword({ newPassword: password, token })
      if (result.error) {
        setError('This reset link is invalid or expired. Request a new password-reset email.')
        return
      }
      setDone(true)
    } catch {
      setError('We could not reset your password. Request a new link and try again.')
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
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#20c9b2]">Secure account recovery</p>
        <h1 className="text-2xl font-semibold tracking-tight">Set a new password</h1>
        {done ? (
          <div className="mt-6 space-y-4">
            <p role="status" className="rounded-lg border border-[#20c9b2]/30 bg-[#20c9b2]/10 px-3 py-3 text-sm text-[#83e6d9]">Your password has been changed. Other active sessions have been revoked.</p>
            <Link href="/sign-in" className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#20c9b2] text-sm font-semibold text-[#05211f]">Continue to sign in</Link>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-[#9aa9bb]">Choose a new password with at least 8 characters.</p>
            <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
              <label htmlFor="password" className="text-sm font-medium">New password</label>
              <input id="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password}
                onChange={event => setPassword(event.target.value)}
                className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none focus:border-[#20c9b2]" />
              <label htmlFor="confirm-password" className="text-sm font-medium">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none focus:border-[#20c9b2]" />
              {error && <p role="alert" className="rounded-lg border border-[#fb6471]/30 bg-[#fb6471]/10 px-3 py-2 text-sm text-[#ff9aa3]">{error}</p>}
              <button type="submit" disabled={pending || !token || invalid} className="mt-2 h-11 rounded-lg bg-[#20c9b2] px-4 text-sm font-semibold text-[#05211f] disabled:opacity-60">{pending ? 'Updating…' : 'Update password'}</button>
            </form>
          </>
        )}
      </section>
    </main>
  )
}
