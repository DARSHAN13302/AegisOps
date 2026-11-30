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
      const result = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password })

      if (result.error) {
        setError('We could not verify those details. Check them and try again.')
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError('Sign-in is temporarily unavailable. Please try again.')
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
            Account access is paused until a random authentication key of at least 32 characters is configured.
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isSignUp && (
            <div className="flex flex-col gap-2">
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={100}
                className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20"
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20"
            />
          </div>
          {error && <p role="alert" className="rounded-lg border border-[#fb6471]/30 bg-[#fb6471]/10 px-3 py-2 text-sm text-[#ff9aa3]">{error}</p>}
          <button
            type="submit"
            disabled={pending || !authConfigured}
            className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-[#20c9b2] px-4 text-sm font-semibold text-[#05211f] transition hover:bg-[#35dac4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20c9b2] disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#9aa9bb]">
          {isSignUp ? 'Already have an account? ' : 'New to AegisOps? '}
          <Link href={isSignUp ? '/sign-in' : '/sign-up'} className="font-medium text-[#48d8c6] underline-offset-4 hover:underline">
            {isSignUp ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <p className="mt-7 border-t border-[#243248] pt-5 text-xs leading-5 text-[#75869b]">
          The security overview contains simulated demonstration data. A signed-in account does not enable live monitoring or connect external security providers.
        </p>
      </section>
    </main>
  )
}
