import { AppShell } from '@/components/layout/AppShell'
import { GoalDialog } from '@/features/GoalDialog'
import { Dashboard } from '@/pages/Dashboard'
import { Goals } from '@/pages/Goals'
import { Planning } from '@/pages/Planning'
import { Settings } from '@/pages/Settings'
import { Timeline } from '@/pages/Timeline'
import { AuthGate, useAuth } from '@/auth'
import { StoreProvider } from '@/store'
import { CloudSync } from '@/sync'
import { UIProvider, useUI } from '@/ui'

function Router() {
  const { page } = useUI()
  switch (page) {
    case 'planning': return <Planning />
    case 'goals': return <Goals />
    case 'timeline': return <Timeline />
    case 'settings': return <Settings />
    default: return <Dashboard />
  }
}

/** Só existe no modo nuvem: liga a sincronização com o Supabase. */
function Sync() {
  const { user } = useAuth()
  return user ? <CloudSync userId={user.id} /> : null
}

export default function App() {
  return (
    <AuthGate>
      {(initial) => (
        <StoreProvider initial={initial}>
          <Sync />
          <UIProvider>
            <AppShell><Router /></AppShell>
            <GoalDialog />
          </UIProvider>
        </StoreProvider>
      )}
    </AuthGate>
  )
}
