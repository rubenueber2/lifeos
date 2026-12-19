import { AppShell } from '@/components/layout/AppShell'
import { GoalDialog } from '@/features/GoalDialog'
import { Dashboard } from '@/pages/Dashboard'
import { Goals } from '@/pages/Goals'
import { Planning } from '@/pages/Planning'
import { Timeline } from '@/pages/Timeline'
import { AuthGate } from '@/auth'
import { StoreProvider } from '@/store'
import { UIProvider, useUI } from '@/ui'

function Router() {
  const { page } = useUI()
  switch (page) {
    case 'planning': return <Planning />
    case 'goals': return <Goals />
    case 'timeline': return <Timeline />
    default: return <Dashboard />
  }
}

export default function App() {
  return (
    <AuthGate>
      <StoreProvider>
        <UIProvider>
          <AppShell><Router /></AppShell>
          <GoalDialog />
        </UIProvider>
      </StoreProvider>
    </AuthGate>
  )
}
