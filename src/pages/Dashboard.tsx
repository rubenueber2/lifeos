import { AlertTriangle, CheckCircle2, Clock, Sparkles, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { EmptyState, PageHeader } from '@/components/layout/AppShell'
import { CategoryChip, STATUS_COLOR } from '@/features/badges'
import { computeStats, goalsPerYear, isOverdue, progressByCategory, sortByDeadline, upcomingGoals } from '@/lib/goals'
import { formatDate } from '@/lib/utils'
import { useStore } from '@/store'
import { useUI } from '@/ui'

const tooltipStyle = {
  backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--popover-foreground))',
}
const axisTick = { fill: 'currentColor', fontSize: 11 }

function Stat({ label, value, icon, tone, onClick }: { label: string; value: number; icon: ReactNode; tone: string; onClick?: () => void }) {
  return (
    <Card
      role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick}
      onKeyDown={(e) => onClick && e.key === 'Enter' && onClick()}
      className={`p-4 ${onClick ? 'cursor-pointer transition hover:border-primary/50' : ''}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="flex size-8 items-center justify-center rounded-lg" style={{ backgroundColor: tone + '22', color: tone }}>{icon}</span>
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums">{value}</p>
    </Card>
  )
}

export function Dashboard() {
  const { data, dispatch, planGoals, activePlan } = useStore()
  const { showGoals, openGoal } = useUI()

  if (planGoals.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle={`${activePlan.name} · ${activePlan.startYear}–${activePlan.endYear}`} />
        <EmptyState title="Nenhum objetivo ainda" text="Crie seu primeiro objetivo para começar a acompanhar seu planejamento." action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => openGoal('new')}>Criar objetivo</Button>
            <Button variant="outline" onClick={() => dispatch({ type: 'goal/addStarters' })}><Sparkles />Começar com sugestões</Button>
          </div>
        } />
      </>
    )
  }

  const s = computeStats(planGoals)
  const cats = progressByCategory(planGoals, data.categories).filter((c) => c.total > 0)
  const upcoming = upcomingGoals(planGoals, 5)
  const late = sortByDeadline(planGoals.filter((g) => isOverdue(g)))
  const statusData = [
    { name: 'Concluídos', value: s.done, color: STATUS_COLOR.done },
    { name: 'Em andamento', value: s.inProgress, color: STATUS_COLOR.in_progress },
    { name: 'Não iniciados', value: s.notStarted, color: STATUS_COLOR.not_started },
  ].filter((d) => d.value > 0)
  const years = goalsPerYear(planGoals)

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`${activePlan.name} · ${activePlan.startYear}–${activePlan.endYear}`} />

      {late.length > 0 && (
        <Card className="mb-4 border-destructive/40 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-destructive"><AlertTriangle className="size-4" />{late.length === 1 ? '1 objetivo atrasado' : `${late.length} objetivos atrasados`}</p>
          <ul className="mt-2 space-y-1">
            {late.slice(0, 3).map((g) => (
              <li key={g.id}>
                <button onClick={() => openGoal(g.id)} className="flex w-full items-center justify-between gap-3 rounded px-1 py-1 text-left text-sm hover:bg-accent/50">
                  <span className="min-w-0 truncate">{g.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">venceu em {formatDate(g.deadline)}</span>
                </button>
              </li>
            ))}
          </ul>
          {late.length > 3 && <Button variant="ghost" size="sm" className="mt-1" onClick={() => showGoals({ status: 'overdue' })}>Ver todos ({late.length})</Button>}
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total de objetivos" value={s.total} icon={<Target className="size-4" />} tone="#6366f1" onClick={() => showGoals({})} />
        <Stat label="Concluídos" value={s.done} icon={<CheckCircle2 className="size-4" />} tone="#10b981" onClick={() => showGoals({ status: 'done' })} />
        <Stat label="Pendentes" value={s.pending} icon={<Clock className="size-4" />} tone="#f59e0b" />
        <Stat label="Atrasados" value={s.overdue} icon={<AlertTriangle className="size-4" />} tone="#ef4444" onClick={() => showGoals({ status: 'overdue' })} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>Progresso geral</CardTitle></CardHeader>
          <CardContent>
            <p className="text-5xl font-bold tabular-nums">{s.progress}<span className="text-2xl text-muted-foreground">%</span></p>
            <Progress value={s.progress} className="mt-4 h-3" />
            <p className="mt-3 text-xs text-muted-foreground">Média do progresso dos {s.total} objetivos · Concluídos: {s.done} · Em andamento: {s.inProgress}.</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Status dos objetivos</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={46} outerRadius={70} cy="45%" paddingAngle={2} stroke="none">
                  {statusData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: 'inherit' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Progresso por categoria</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {cats.map(({ category, progress, done, total }) => (
              <button key={category.id} className="block w-full text-left" onClick={() => showGoals({ categoryId: category.id })}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <CategoryChip category={category} className="text-foreground" />
                  <span className="tabular-nums text-muted-foreground">{done}/{total} · <b className="text-foreground">{progress}%</b></span>
                </div>
                <Progress value={progress} color={category.color} />
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Próximos objetivos</CardTitle></CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhum objetivo futuro com prazo definido.</p>
            ) : (
              <ul className="divide-y divide-border">
                {upcoming.map((g) => (
                  <li key={g.id}>
                    <button onClick={() => openGoal(g.id)} className="flex w-full items-center gap-3 py-2.5 text-left hover:opacity-80">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{g.title}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(g.deadline)}</p>
                      </div>
                      <span className="text-xs font-semibold tabular-nums">{g.progress}%</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 text-muted-foreground">
        <Card>
          <CardHeader><CardTitle className="text-card-foreground">Objetivos por ano de prazo</CardTitle></CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={years}>
                <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.12} />
                <XAxis dataKey="year" tick={axisTick} stroke="currentColor" strokeOpacity={0.3} />
                <YAxis allowDecimals={false} tick={axisTick} stroke="none" width={28} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'currentColor', fillOpacity: 0.08 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="concluidos" name="Concluídos" stackId="a" fill={STATUS_COLOR.done} />
                <Bar dataKey="pendentes" name="Pendentes" stackId="a" fill={STATUS_COLOR.in_progress} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
