import 'server-only'
import { betterAuth } from 'better-auth'
import { getPool } from '@/lib/db'
import { sendPasswordResetEmail } from '@/lib/server/email'

function createAuth() {
  const canonicalUrl = process.env.BETTER_AUTH_URL
  const trustedOrigins = new Set<string>()

  for (const candidate of [
    canonicalUrl,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000'] : []),
  ]) {
    if (!candidate) continue
    try {
      const url = new URL(candidate)
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        trustedOrigins.add(url.origin)
      }
    } catch {
      // Ignore malformed optional origins rather than failing auth initialization.
    }
  }

  return betterAuth({
    database: getPool(),
    baseURL: canonicalUrl ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : undefined),
    trustedOrigins: [...trustedOrigins],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      disableSignUp: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendPasswordResetEmail({ to: user.email, url })
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    ...(process.env.NODE_ENV === 'development'
      ? {
          advanced: {
            defaultCookieAttributes: {
              sameSite: 'lax' as const,
              secure: false,
            },
          },
        }
      : {}),
  })
}

type AuthInstance = ReturnType<typeof createAuth>

let authInstance: AuthInstance | undefined

export function getAuth(): AuthInstance {
  if (!authInstance) {
    authInstance = createAuth()
  }

  return authInstance
}
