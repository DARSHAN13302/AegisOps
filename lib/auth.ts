import 'server-only'
import { betterAuth } from 'better-auth'
import { username } from 'better-auth/plugins'
import { getPool } from '@/lib/db'
import { isUsernameValid, normalizeUsername } from '@/lib/username-policy'

function createAuth() {
  const projectProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const vercelUrl = process.env.VERCEL_URL

  return betterAuth({
    database: getPool(),
    baseURL:
      process.env.BETTER_AUTH_URL ??
      (projectProductionUrl
        ? 'https://' + projectProductionUrl
        : vercelUrl
          ? 'https://' + vercelUrl
          : process.env.V0_RUNTIME_URL ??
            (process.env.NODE_ENV === 'development'
              ? 'https://aegisops-security-platform-prototype-c0d8b61733ab1de4.v0.build'
              : undefined)),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      disableSignUp: process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview',
    },
    // Keep registration and username probing unavailable on the production deployment.
    disabledPaths:
      process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview'
        ? ['/is-username-available']
        : [],
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 30,
        usernameNormalization: normalizeUsername,
        usernameValidator: isUsernameValid,
        validationOrder: {
          username: 'post-normalization',
        },
      }),
    ],
    // Counters are shared by serverless instances; apply migration 003 before deploying.
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: 'database',
      modelName: 'rateLimit',
      customRules: {
        '/is-username-available': { window: 60, max: 12 },
        '/sign-up/email': { window: 60, max: 5 },
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-in/username': { window: 60, max: 5 },
      },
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
            ...(process.env.VERCEL_URL ? ['https://' + process.env.VERCEL_URL] : []),
            ...(projectProductionUrl ? ['https://' + projectProductionUrl] : []),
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
