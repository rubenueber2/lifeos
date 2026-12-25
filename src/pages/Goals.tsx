import { useMemo, useState } from 'react'
import { LayoutGrid, Plus, Search, Sparkles, Table2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/layout/AppShell'
import { GoalCards, GoalTable } from '@/features/GoalViews'
import { EMPTY_FILTERS, filterGoals, PRIORITY_LABEL, sortByDeadline, STATUS_LABEL, type Filters } from '@/lib/goals'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { useUI } from '@/ui'
import type { Priority, Status } from '@/types'

const VIEW_KEY = 'lifeos:view'
type View = 'cards' | 'table'
const readView = (): View => {
  try { return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards' } catch { return 'cards' }
}

export function Goals() {
  const { data, dispatch, planGoals } = useStore()
  const { filters, setFilters, openGoal } = useUI()
  const [view, setViewState] = useState<View>(readView)
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ } }

  const list = useMemo(() => sortByDeadline(filterGoals(planGoals, filters)), [planGoals, filters])
  const hasFilter = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)
  const patch = (p: Partial<Filters>) => setFilters({ ...filters, ...p })

  return (
    <>
      <PageHeader
        title="Objetivos" subtitle={`${list.length} de ${planGoals.length} objetivos`}
        actions={
          <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="Modo de visualização">
            {([['cards', LayoutGrid, 'Cards'], ['table', Table2, 'Tabela']] as const).map(([v, Icon, label]) => (
              <button
                key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={cn('flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium', view === v ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                <Icon className="size-3.5" />{label}
              </button>
            ))}
          </div>
        }
      />

      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Buscar objetivos" placeholder="Buscar objetivo…" className="pl-9" value={filters.search} onChange={(e) => patch({ search: e.target.value })} />
        </div>
        <Select aria-label="Filtrar por categoria" value={filters.categoryId} onChange={(e) => patch({ categoryId: e.target.value })}>
          <option value="">Todas as categorias</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select aria-label="Filtrar por status" value={filters.status} onChange={(e) => patch({ status: e.target.value as Filters['status'] })}>
          <option value="">Todos os status</option>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          <option value="overdue">Atrasados</option>
        </Select>
        <Select aria-label="Filtrar por prioridade" value={filters.priority} onChange={(e) => patch({ priority: e.target.value as Filters['priority'] })}>
          <option value="">Todas as prioridades</option>
          {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
        </Select>
        <Button variant="ghost" disabled={!hasFilter} onClick={() => setFilters(EMPTY_FILTERS)}><X />Limpar</Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title={planGoals.length === 0 ? 'Nenhum objetivo ainda' : 'Nada encontrado'}
          text={planGoals.length === 0 ? 'Crie o primeiro objetivo deste planejamento.' : 'Nenhum objetivo corresponde aos filtros atuais.'}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => openGoal('new', filters.categoryId || undefined)}><Plus />Novo objetivo</Button>
              {hasFilter && <Button variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>Limpar filtros</Button>}
              {planGoals.length === 0 && <Button variant="outline" onClick={() => dispatch({ type: 'goal/addStarters' })}><Sparkles />Começar com sugestões</Button>}
            </div>
          }
        />
      ) : view === 'cards' ? (
        <GoalCards goals={list} categories={data.categories} onOpen={openGoal} />
      ) : (
        <GoalTable goals={list} categories={data.categories} onOpen={openGoal} />
      )}
    </>
  )
}
