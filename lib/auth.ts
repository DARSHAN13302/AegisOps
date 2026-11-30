import 'server-only'
import { betterAuth } from 'better-auth'
import { getPool } from '@/lib/db'

function createAuth() {
  return betterAuth({
    database: getPool(),
    baseURL:
      process.env.BETTER_AUTH_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : process.env.V0_RUNTIME_URL ??
            (process.env.NODE_ENV === 'development'
              ? 'https://aegisops-security-platform-prototype-c0d8b61733ab1de4.v0.build'
              : undefined)),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      disableSignUp: process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview',
    },
    trustedOrigins: [
      ...(process.env.NODE_ENV === 'development'
        ? [
            'http://localhost:3000',
            ...(process.env.V0_RUNTIME_URL
              ? [process.env.V0_RUNTIME_URL]
              : ['https://aegisops-security-platform-prototype-c0d8b61733ab1de4.v0.build']),
            ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
            ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
            ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
          ]
        : []),
      ...(process.env.NODE_ENV === 'production'
        ? [
            ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
            ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
              ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
              : []),
          ]
        : []),
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    ...(process.env.NODE_ENV === 'development'
      ? {
          advanced: {
            defaultCookieAttributes: {
              sameSite: 'none' as const,
              secure: true,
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