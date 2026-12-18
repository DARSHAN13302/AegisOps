import 'server-only'

type PasswordResetEmail = {
  to: string
  url: string
}

/**
 * Sends password reset links through Resend.
 *
 * Required environment variable: RESEND_API_KEY.
 * RESEND_FROM_EMAIL must be a sender/domain verified in the Resend account.
 * The onboarding@resend.dev sender is only a provider test sender and Resend
 * restricts it to the account owner's verified email address.
 */
export async function sendPasswordResetEmail({ to, url }: PasswordResetEmail) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error('Password reset email provider is not configured.')
  }

  const resetUrl = new URL(url)
  if (resetUrl.protocol !== 'https:' && resetUrl.hostname !== 'localhost') {
    throw new Error('Refusing to send a password reset link to an insecure URL.')
  }

  const from = process.env.RESEND_FROM_EMAIL ?? 'AegisOps <onboarding@resend.dev>'
  const safeUrl = resetUrl.toString().replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  const text = [
    'We received a request to reset your AegisOps password.',
    '',
    `Reset your password: ${resetUrl.toString()}`,
    '',
    'This link expires in 60 minutes. If you did not request this, ignore this email.',
  ].join('\n')
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#152238"><h2>Reset your AegisOps password</h2><p>We received a request to reset your password.</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;background:#20c9b2;color:#05211f;text-decoration:none;border-radius:8px;font-weight:700">Reset password</a></p><p>This link expires in 60 minutes. If you did not request this, you can ignore this email.</p></div>`

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Reset your AegisOps password',
      text,
      html,
    }),
    cache: 'no-store',
  })

  if (!response.ok) {
    // Do not log the reset URL, token, recipient, or provider response body.
    console.error('AegisOps password-reset email provider rejected the request.', {
      status: response.status,
    })
    throw new Error('Password reset email could not be sent.')
  }
}
