'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import {
  getUsernameValidationError,
  normalizeUsername,
} from '@/lib/username-policy'

type AuthFormProps = { mode: 'sign-in' | 'sign-up'; authConfigured: boolean }
type UsernameStatus = 'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'error'

export function AuthForm({ mode, authConfigured }: AuthFormProps) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')
  const [checkedUsername, setCheckedUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const isSignUp = mode === 'sign-up'
  const normalizedUsername = normalizeUsername(username)
  const usernameValidationError = getUsernameValidationError(username)

  useEffect(() => {
    if (!isSignUp) return

    let cancelled = false

    if (!username.trim()) {
      setCheckedUsername('')
      setUsernameStatus('idle')
      return
    }

    if (usernameValidationError) {
      setCheckedUsername('')
      setUsernameStatus('invalid')
      return
    }

    setUsernameStatus('checking')
    const timeoutId = window.setTimeout(() => {
      void authClient.isUsernameAvailable({ username: normalizedUsername })
        .then(({ data, error: availabilityError }) => {
          if (cancelled) return
          if (availabilityError || !data) {
            setCheckedUsername(normalizedUsername)
            setUsernameStatus('error')
            return
          }
          setCheckedUsername(normalizedUsername)
          setUsernameStatus(data.available ? 'available' : 'taken')
        })
        .catch(() => {
          if (cancelled) return
          setCheckedUsername(normalizedUsername)
          setUsernameStatus('error')
        })
    }, 450)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
    }
  }, [isSignUp, normalizedUsername, username, usernameValidationError])

  const usernameHelperText = !username.trim()
    ? '3–30 characters; letters, numbers, underscores, and periods.'
    : usernameValidationError
      ?? (usernameStatus === 'checking'
        ? 'Checking availability…'
        : usernameStatus === 'available'
          ? 'Username is available.'
          : usernameStatus === 'taken'
            ? 'That username is already in use. Choose another.'
            : usernameStatus === 'error'
              ? 'Availability could not be checked. Please retry shortly.'
              : 'Enter a valid username.')

  const usernameHelperClass = usernameStatus === 'available'
    ? 'text-[#48d8c6]'
    : usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'error'
      ? 'text-[#ff9aa3]'
      : 'text-[#9aa9bb]'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (isSignUp) {
      if (usernameValidationError) {
        setError(usernameValidationError)
        return
      }
      if (
        usernameStatus !== 'available' ||
        checkedUsername !== normalizedUsername
      ) {
        setError('Wait for the username availability check to finish before creating your account.')
        return
      }
    }

    setPending(true)

    try {
      const result = isSignUp
        ? await authClient.signUp.email({
            name,
            email: email.trim(),
            username: username.trim(),
            password,
          })
        : identifier.trim().includes('@')
          ? await authClient.signIn.email({
              email: identifier.trim(),
              password,
            })
          : await authClient.signIn.username({
              username: identifier.trim(),
              password,
            })

      if (result.error) {
        setError(isSignUp
          ? 'We could not create the account. The username or email may have just been claimed; check your details and try again.'
          : 'We could not verify those details. Check them and try again.')
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError(isSignUp
        ? 'Account creation is temporarily unavailable. Please retry shortly.'
        : 'Sign-in is temporarily unavailable. Please try again.')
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
              : 'Sign in with your email address or username.'}
          </p>
        </div>

        {!authConfigured && (
          <p role="status" className="mb-5 rounded-lg border border-[#f5a94b]/30 bg-[#f5a94b]/10 px-3 py-2 text-sm leading-5 text-[#f7c57e]">
            Account access is paused until a random authentication key of at least 32 characters is configured.
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isSignUp && (
            <>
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
              <div className="flex flex-col gap-2">
                <label htmlFor="username" className="text-sm font-medium">Username</label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    setUsernameStatus('idle')
                    setCheckedUsername('')
                  }}
                  required
                  minLength={3}
                  maxLength={30}
                  aria-describedby="username-availability"
                  aria-invalid={Boolean(username.trim()) && (Boolean(usernameValidationError) || usernameStatus === 'taken')}
                  className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20"
                  placeholder="e.g. aegis.analyst"
                />
                <p id="username-availability" role="status" aria-live="polite" className={usernameHelperClass}>
                  {usernameHelperText}
                </p>
              </div>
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
            </>
          )}

          {!isSignUp && (
            <div className="flex flex-col gap-2">
              <label htmlFor="identifier" className="text-sm font-medium">Email or username</label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
                maxLength={254}
                className="h-11 rounded-lg border border-[#304058] bg-[#0a1421] px-3 text-sm outline-none transition focus:border-[#20c9b2] focus:ring-2 focus:ring-[#20c9b2]/20"
              />
            </div>
          )}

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
            disabled={
              pending ||
              !authConfigured ||
              (isSignUp && (
                usernameStatus !== 'available' ||
                checkedUsername !== normalizedUsername
              ))
            }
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
