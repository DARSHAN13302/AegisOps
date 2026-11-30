import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { auth } from '@/lib/auth'

export default async function SignUpPage() {
  const requestHeaders = await headers()
  const authConfigured = (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32
  if (authConfigured) {
    const session = await auth.api.getSession({ headers: requestHeaders })
    if (session?.user) redirect('/')
  }
  return <AuthForm mode="sign-up" authConfigured={authConfigured} />
}
