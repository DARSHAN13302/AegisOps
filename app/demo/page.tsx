import AegisOps from '@/components/aegis-ops'

/**
 * Public investor walkthrough.
 *
 * The AegisOps shell already has a dedicated demoMode that selects the
 * in-browser DemoOperations module, removes sign-out controls, labels the
 * workspace as synthetic, and avoids authenticated persistence APIs.
 * Keep this route public and never pass a real user or tenant here.
 */
export const dynamic = 'force-dynamic'

export default function DemoPage() {
  return (
    <AegisOps
      user={{ name: 'Investor Demo', email: 'demo@aegisops.local' }}
      persistedCounts={null}
      demoMode
    />
  )
}
