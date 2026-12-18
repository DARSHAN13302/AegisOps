import { ResetPasswordForm } from '@/components/reset-password-form'

export const dynamic = 'force-dynamic'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>
}) {
  const params = await searchParams
  return <ResetPasswordForm token={params.token} invalid={Boolean(params.error)} />
}
