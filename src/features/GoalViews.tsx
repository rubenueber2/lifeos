import { CalendarCheck, CalendarDays, Gift, ListChecks } from 'lucide-react'
import type { Category, Goal } from '@/types'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { getStatus, isOverdue } from '@/lib/goals'
import { cn, formatDate } from '@/lib/utils'
import { CategoryChip, PriorityBadge, STATUS_COLOR, StatusBadge } from './badges'

interface Props {
  goals: Goal[]
  categories: Category[]
  onOpen: (id: string) => void
}

const barColor = (g: Goal) => (isOverdue(g) ? STATUS_COLOR.overdue : getStatus(g.progress) === 'done' ? STATUS_COLOR.done : undefined)

export function GoalCards({ goals, categories, onOpen }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {goals.map((g) => {
        const cat = categories.find((c) => c.id === g.categoryId)
        const tasksDone = g.tasks.filter((t) => t.done).length
        return (
          <Card
            key={g.id} role="button" tabIndex={0} aria-label={`Abrir objetivo ${g.title}`}
            onClick={() => onOpen(g.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(g.id))}
            className={cn('group flex cursor-pointer flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isOverdue(g) && 'border-destructive/40')}
          >
            <div className="flex items-start justify-between gap-2">
              <CategoryChip category={cat} />
              <PriorityBadge priority={g.priority} />
            </div>
            <h3 className="text-sm font-semibold leading-snug">{g.title}</h3>
            {g.description && <p className="line-clamp-2 text-xs text-muted-foreground">{g.description}</p>}
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">Progresso</span>
                <span className="font-semibold tabular-nums">{g.progress}%</span>
              </div>
              <Progress value={g.progress} color={barColor(g)} />
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{formatDate(g.deadline)}</span>
              {g.completedAt && <span className="inline-flex items-center gap-1 text-success"><CalendarCheck className="size-3.5" />Concluído em {formatDate(g.completedAt)}</span>}
              {g.tasks.length > 0 && <span className="inline-flex items-center gap-1"><ListChecks className="size-3.5" />{tasksDone}/{g.tasks.length}</span>}
              {g.reward && <span className="inline-flex items-center gap-1" title={g.reward}><Gift className="size-3.5" />Recompensa</span>}
            </div>
            <StatusBadge goal={g} />
          </Card>
        )
      })}
    </div>
  )
}

export function GoalTable({ goals, categories, onOpen }: Props) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            {['Objetivo', 'Categoria', 'Prazo', 'Concluído em', 'Progresso', 'Prioridade', 'Status'].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {goals.map((g) => (
            <tr
              key={g.id} tabIndex={0} onClick={() => onOpen(g.id)}
              onKeyDown={(e) => e.key === 'Enter' && onOpen(g.id)}
              className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
            >
              <td className="max-w-[320px] px-4 py-3 font-medium">{g.title}</td>
              <td className="px-4 py-3"><CategoryChip category={categories.find((c) => c.id === g.categoryId)} /></td>
              <td className={cn('whitespace-nowrap px-4 py-3 text-xs', isOverdue(g) ? 'text-destructive' : 'text-muted-foreground')}>{formatDate(g.deadline)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{g.completedAt ? formatDate(g.completedAt) : '—'}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Progress value={g.progress} color={barColor(g)} className="w-24" />
                  <span className="w-9 text-xs tabular-nums">{g.progress}%</span>
                </div>
              </td>
              <td className="px-4 py-3"><PriorityBadge priority={g.priority} /></td>
              <td className="px-4 py-3"><StatusBadge goal={g} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
