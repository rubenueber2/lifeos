import { useMemo, useState } from 'react'
import { EmptyState, PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { CategoryChip, STATUS_COLOR } from '@/features/badges'
import { getStatus, groupTimeline, isOverdue } from '@/lib/goals'
import { cn, formatDate, monthName, todayISO } from '@/lib/utils'
import { useStore } from '@/store'
import { useUI } from '@/ui'

export function Timeline() {
  const { data, planGoals, activePlan } = useStore()
  const { openGoal } = useUI()
  const [categoryId, setCategoryId] = useState('')

  const groups = useMemo(
    () => groupTimeline(planGoals.filter((g) => !categoryId || g.categoryId === categoryId)),
    [planGoals, categoryId],
  )
  const now = todayISO()
  const todayKey = now.slice(0, 7)
  const todayIdx = groups.findIndex((g) => g.year !== null && g.key >= todayKey)
  const noDateIdx = groups.findIndex((g) => g.key === 'sem-prazo')
  /** Todos os prazos já passaram: o marcador "Hoje" vai ao final (ou antes do grupo sem prazo). */
  const markerAt = todayIdx !== -1 ? todayIdx : noDateIdx !== -1 ? noDateIdx : groups.length

  return (
    <>
      <PageHeader
        title="Timeline" subtitle={`${activePlan.name} · objetivos por prazo de conclusão`}
        actions={
          <Select aria-label="Filtrar por categoria" className="w-56" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Todas as categorias</option>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        }
      />
      {groups.length === 0 ? (
        <EmptyState title="Timeline vazia" text="Cadastre objetivos para vê-los distribuídos no tempo." action={<Button onClick={() => openGoal('new', categoryId || undefined)}>Novo objetivo</Button>} />
      ) : (
        <ol className="relative ml-3 border-l border-border pl-6 sm:ml-4">
          {groups.map((grp, i) => {
            const showYear = grp.year !== null && (i === 0 || groups[i - 1].year !== grp.year)
            return (
              <li key={grp.key} className="pb-7">
                {i === markerAt && <TodayMarker date={now} />}
                {showYear && <h2 className="mb-3 -ml-1 text-xl font-bold tracking-tight">{grp.year}</h2>}
                <div className="relative">
                  <span className="absolute -left-[29px] top-1 size-2.5 rounded-full border-2 border-border bg-background" />
                  <h3 className="mb-2 text-sm font-semibold capitalize text-muted-foreground">
                    {grp.month === null ? 'Sem prazo definido' : monthName(grp.month)}
                  </h3>
                  <div className="space-y-2">
                    {grp.goals.map((g) => {
                      const st = getStatus(g.progress)
                      const color = isOverdue(g) ? STATUS_COLOR.overdue : STATUS_COLOR[st]
                      return (
                        <button
                          key={g.id} onClick={() => openGoal(g.id)}
                          className="flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition hover:border-primary/50"
                          style={{ borderLeftColor: color, borderLeftWidth: 3 }}
                        >
                          <div className="min-w-0 flex-1">
                            <p className={cn('truncate text-sm font-medium', st === 'done' && 'text-muted-foreground line-through')}>{g.title}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                              <CategoryChip category={data.categories.find((c) => c.id === g.categoryId)} />
                              {g.deadline && <span className={cn(isOverdue(g) && 'font-medium text-destructive')}>{formatDate(g.deadline)}{isOverdue(g) && ' · atrasado'}</span>}
                            </div>
                          </div>
                          <div className="hidden w-28 sm:block"><Progress value={g.progress} color={color} /></div>
                          <span className="w-10 text-right text-xs font-semibold tabular-nums">{g.progress}%</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </li>
            )
          })}
          {markerAt === groups.length && <li className="pb-2"><TodayMarker date={now} /></li>}
        </ol>
      )}
    </>
  )
}

function TodayMarker({ date }: { date: string }) {
  return (
    <div className="relative mb-6 flex items-center gap-3" aria-label="Hoje">
      <span className="absolute -left-[30px] size-3 rounded-full bg-primary ring-4 ring-primary/25" />
      <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">Hoje · {formatDate(date)}</span>
      <span className="h-px flex-1 bg-primary/40" />
    </div>
  )
}
