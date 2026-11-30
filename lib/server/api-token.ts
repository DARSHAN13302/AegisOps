import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'

const tokenLifetimeSeconds = 5 * 60
const tokenIssuer = 'aegisops-web'
const tokenAudience = 'aegisops-api'
const keyDerivationLabel = 'aegisops-fastapi-token-v1'

export function createApiAccessToken(userId: string, tenantId: string, sessionId: string, role: string) {
  const secret = process.env.AEGIS_SERVICE_TOKEN_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('AEGIS_SERVICE_TOKEN_SECRET must be at least 32 characters before issuing API tokens.')
  }

  const scopes = ['assets:read', 'events:read', 'alerts:read', 'incidents:read', 'integrations:read', 'audit:read']
  if (['owner', 'admin', 'analyst'].includes(role)) {
    scopes.push('assets:write', 'events:write', 'alerts:write', 'incidents:write')
  }

  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({
    sub: userId,
    tenant_id: tenantId,
    session_id: sessionId,
    jti: randomUUID(),
    scope: scopes,
    iss: tokenIssuer,
    aud: tokenAudience,
    iat: now,
    exp: now + tokenLifetimeSeconds,
  })).toString('base64url')
  const signingKey = createHmac('sha256', secret).update(keyDerivationLabel).digest()
  const signature = createHmac('sha256', signingKey).update(`${header}.${payload}`).digest('base64url')

  return { accessToken: `${header}.${payload}.${signature}`, expiresIn: tokenLifetimeSeconds }
}
