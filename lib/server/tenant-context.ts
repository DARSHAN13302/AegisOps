import 'server-only'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { getAuth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  aegisAuditRecords,
  aegisMemberships,
  aegisTenants,
} from '@/lib/db/schema'

export async function getTenantContext() {
  const session = await getAuth().api.getSession({ headers: await headers() })
  if (!session?.user) return null

  const user = session.user
  const tenantId = `personal_${user.id}`
  const slug = `personal-${user.id}`

  const tenant = await db.transaction(async (tx) => {
    await tx
      .insert(aegisTenants)
      .values({ id: tenantId, name: 'Personal workspace', slug })
      .onConflictDoNothing()

    const [membership] = await tx
      .insert(aegisMemberships)
      .values({
        id: randomUUID(),
        tenantId,
        userId: user.id,
        role: 'owner',
      })
      .onConflictDoNothing()
      .returning({ id: aegisMemberships.id })

    if (membership) {
      await tx.insert(aegisAuditRecords).values({
        id: randomUUID(),
        tenantId,
        userId: user.id,
        actorId: user.id,
        correlationId: randomUUID(),
        action: 'tenant.bootstrap',
        resourceType: 'tenant',
        resourceId: tenantId,
        outcome: 'success',
        metadata: { source: 'first_authenticated_visit' },
      })
    }

    const [authorizedTenant] = await tx
      .select({
        id: aegisTenants.id,
        name: aegisTenants.name,
        status: aegisTenants.status,
        role: aegisMemberships.role,
      })
      .from(aegisMemberships)
      .innerJoin(aegisTenants, eq(aegisTenants.id, aegisMemberships.tenantId))
      .where(and(
        eq(aegisMemberships.userId, user.id),
        eq(aegisMemberships.tenantId, tenantId),
      ))
      .limit(1)

    if (!authorizedTenant || authorizedTenant.status !== 'active') {
      throw new Error('Active tenant membership could not be established.')
    }
    return authorizedTenant
  })

  return { user, session: session.session, tenant }
}


/**
 * Resolve an already-provisioned tenant without creating tenant, membership,
 * or audit rows. Use this for GET/status/diagnostic routes that must be
 * genuinely read-only, including the first call from a new browser session.
 */
export async function getExistingTenantContext() {
  const session = await getAuth().api.getSession({ headers: await headers() })
  if (!session?.user) return null

  const user = session.user
  const tenantId = `personal_${user.id}`
  const [authorizedTenant] = await db
    .select({
      id: aegisTenants.id,
      name: aegisTenants.name,
      status: aegisTenants.status,
      role: aegisMemberships.role,
    })
    .from(aegisMemberships)
    .innerJoin(aegisTenants, eq(aegisTenants.id, aegisMemberships.tenantId))
    .where(and(
      eq(aegisMemberships.userId, user.id),
      eq(aegisMemberships.tenantId, tenantId),
    ))
    .limit(1)

  if (!authorizedTenant || authorizedTenant.status !== 'active') return null
  return { user, session: session.session, tenant: authorizedTenant }
}
