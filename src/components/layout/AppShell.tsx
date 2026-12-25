import { useState, type ReactNode } from 'react'
import { CalendarRange, Cloud, CloudOff, LayoutDashboard, ListTodo, LogOut, Menu, Moon, Plus, RefreshCw, Settings as SettingsIcon, Sparkles, Sun, Target, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/input'
import { useTheme } from '@/hooks/useTheme'
import { useAuth } from '@/auth'
import { useSyncStatus } from '@/lib/syncStatus'
import { useStore } from '@/store'
import { useUI, type Page } from '@/ui'
import { cn } from '@/lib/utils'

const NAV: { id: Page; label: string; icon: typeof Target }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planning', label: 'Planejamento', icon: Target },
  { id: 'goals', label: 'Objetivos', icon: ListTodo },
  { id: 'timeline', label: 'Timeline', icon: CalendarRange },
  { id: 'settings', label: 'Conta', icon: SettingsIcon },
]

function Nav({ onPick }: { onPick?: () => void }) {
  const { page, navigate } = useUI()
  return (
    <nav className="flex flex-col gap-1" aria-label="Navegação principal">
      {NAV.map(({ id, label, icon: Icon }) => (
        <button
          key={id} onClick={() => { navigate(id); onPick?.() }} aria-current={page === id ? 'page' : undefined}
          className={cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
            page === id ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground')}
        >
          <Icon className="size-4" />{label}
        </button>
      ))}
    </nav>
  )
}

const Logo = () => (
  <div className="flex items-center gap-2.5 px-3">
    <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="size-4" /></div>
    <span className="text-lg font-bold tracking-tight">LifeOS</span>
  </div>
)

export function AppShell({ children }: { children: ReactNode }) {
  const { data, dispatch } = useStore()
  const { openGoal, page, filters } = useUI()
  const { dark, toggle } = useTheme()
  const { logout, user } = useAuth()
  const sync = useSyncStatus()
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-6 border-r border-border bg-card/60 py-5 backdrop-blur lg:flex">
        <Logo />
        <div className="px-3"><Nav /></div>
        <p className="mt-auto px-6 text-[11px] text-muted-foreground">
          {user ? 'Seus dados ficam na sua conta e são sincronizados entre aparelhos.' : 'Dados salvos neste navegador (LocalStorage).'}
        </p>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col gap-6 border-r border-border bg-card py-5">
            <div className="flex items-center justify-between pr-3">
              <Logo />
              <Button variant="ghost" size="icon" aria-label="Fechar menu" onClick={() => setOpen(false)}><X /></Button>
            </div>
            <div className="px-3"><Nav onPick={() => setOpen(false)} /></div>
          </aside>
        </div>
      )}

      <div className="min-w-0 lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
          {/* mesmo container do <main>, para o botão alinhar com o conteúdo em telas largas */}
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:px-6">
            <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" aria-label="Abrir menu" onClick={() => setOpen(true)}><Menu /></Button>
            <Select
              aria-label="Planejamento ativo" className="min-w-0 flex-1 sm:w-auto sm:max-w-xs sm:flex-none"
              value={data.activePlanId} onChange={(e) => dispatch({ type: 'plan/select', id: e.target.value })}
            >
              {data.plans.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.startYear}–{p.endYear})</option>)}
            </Select>
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="icon" aria-label={dark ? 'Ativar modo claro' : 'Ativar modo escuro'} onClick={toggle}>
                {dark ? <Sun /> : <Moon />}
              </Button>
              {user && <SyncBadge status={sync} />}
              <Button variant="ghost" size="icon" aria-label="Sair" title={user ? `Sair (${user.email})` : 'Sair'} onClick={logout}><LogOut /></Button>
              <Button onClick={() => openGoal('new', page === 'goals' ? filters.categoryId || undefined : undefined)}><Plus /><span className="hidden sm:inline">Novo objetivo</span><span className="sm:hidden">Novo</span></Button>
            </div>
          </div>
        </header>
        <main className="mx-auto min-w-0 max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  )
}

const SYNC_LABEL = {
  idle: 'Aguardando', syncing: 'Sincronizando…', synced: 'Sincronizado',
  offline: 'Sem conexão — alterações serão enviadas ao reconectar', error: 'Falha ao sincronizar — tentaremos de novo',
} as const

function SyncBadge({ status }: { status: keyof typeof SYNC_LABEL }) {
  const Icon = status === 'syncing' ? RefreshCw : status === 'offline' || status === 'error' ? CloudOff : Cloud
  return (
    <span role="status" title={SYNC_LABEL[status]} aria-label={SYNC_LABEL[status]}
      className={cn('flex items-center gap-1 px-1 text-xs', status === 'error' || status === 'offline' ? 'text-destructive' : 'text-muted-foreground')}>
      <Icon className={cn('size-4', status === 'syncing' && 'animate-spin')} />
      <span className="hidden sm:inline">{status === 'synced' ? 'Sincronizado' : status === 'syncing' ? 'Sincronizando' : status === 'offline' ? 'Offline' : status === 'error' ? 'Erro' : ''}</span>
    </span>
  )
}

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </div>
    {actions}
  </div>
)

export const EmptyState = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-14 text-center">
    <div className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground"><Target className="size-5" /></div>
    <h3 className="font-semibold">{title}</h3>
    <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    {action}
  </div>
)
