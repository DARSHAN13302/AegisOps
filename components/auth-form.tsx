'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

type AuthFormProps = { mode: 'sign-in' | 'sign-up'; authConfigured: boolean }

export function AuthForm({ mode, authConfigured }: AuthFormProps) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)

    try {
      const normalizedEmail = email.trim().toLowerCase()
      const result = isSignUp
        ? await authClient.signUp.email({
            name: name.trim(),
            email: normalizedEmail,
            password,
            callbackURL: '/',
          })
        : await authClient.signIn.email({
            email: normalizedEmail,
            password,
            rememberMe: true,
            callbackURL: '/',
          })

      if (result.error) {
        const message = result.error.message?.toLowerCase() ?? ''
        if (isSignUp && (message.includes('already') || message.includes('exist'))) {
          setError('An account may already exist for this email. Try signing in or resetting your password.')
        } else if (!isSignUp && (message.includes('invalid') || message.includes('credential') || result.error.status === 401)) {
          setError('The email or password is incorrect. Check both details or reset your password.')
        } else if (result.error.status === 503) {
          setError('Authentication is temporarily unavailable because the server configuration is incomplete.')
        } else {
          setError(isSignUp
            ? 'We could not create your account. Check the details and try again.'
            : 'We could not sign you in. Check the details and try again.')
        }
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError('The authentication service could not be reached. Please try again in a moment.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#080f1c] px-4 py-12 text-[#e5edf7]">
      <section className="w-full max-w-md rounded-2xl border border-[#243248] bg-[#101b2d] p-7 shadow-2xl shadow-black/25 sm:p-9" aria-labelledby="auth-title">
        <Link href="/sign-in" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-[#e5edf7]">
          <span className="grid size-8 place-items-center rounded-lg bg-[#20c9b2] text-[#05211f]">A</span>
          AegisOps
        </Link>
        <div className="mb-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#20c9b2]">Defensive security workspace</p>
          <h1 id="auth-title" className="text-2xl font-semibold tracking-tight">
            {isSignUp ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#9aa9bb]">
            {isSignUp
              ? 'Create an account to open your private workspace.'
              : 'Sign in to continue to your workspace.'}
          </p>
        </div>

        {!authConfigured && (
          <p role="status" className="mb-5 rounded-lg border border-[#f5a94b]/30 bg-[#f5a94b]/10 px-3 py-2 text-sm leading-5 text-[#f7c57e]">
            Account access is paused until a secure authentication key is configured.
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isSignUp && (
            <div className="flex flex-col gap-2">
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <input id="name" name="name" type="text" autoComplete="name" value={name}
                onChange={(event) => setName(event.target.value)} required maxLength={100}
                className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20" />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" value={email}
              onChange={(event) => setEmail(event.target.value)} required maxLength={254}
              className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input id="password" name="password" type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password}
              onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128}
              className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20" />
          </div>
          {!isSignUp && (
            <div className="-mt-1 text-right text-sm">
              <Link href="/forgot-password" className="font-medium text-[#48d8c6] underline-offset-4 hover:underline">Forgot password?</Link>
            </div>
          )}
          {error && <p role="alert" className="rounded-lg border border-[#fb6471]/30 bg-[#fb6471]/10 px-3 py-2 text-sm text-[#ff9aa3]">{error}</p>}
          <button type="submit" disabled={pending || !authConfigured}
            className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-[#20c9b2] px-4 text-sm font-semibold text-[#05211f] transition hover:bg-[#35dac4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20c9b2] disabled:cursor-wait disabled:opacity-60">
            {pending ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        {isSignUp ? (
          <p className="mt-6 text-center text-sm text-[#9aa9bb]">
            Already have an account? <Link href="/sign-in" className="font-medium text-[#48d8c6] hover:underline">Sign in</Link>
          </p>
        ) : (
          <Link href="/demo" className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg border border-[#466078] bg-[#15253a] px-4 text-sm font-semibold text-[#d9e9f8] transition hover:border-[#20c9b2] hover:bg-[#1a3048]">
            Explore the read-only demo
          </Link>
        )}
        <p className="mt-7 border-t border-[#243248] pt-5 text-xs leading-5 text-[#75869b]">
          The demo uses illustrative data only. It does not connect to live telemetry or external security providers.
        </p>
      </section>
    </main>
  )
}
