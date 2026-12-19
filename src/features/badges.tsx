import { AlertTriangle, CheckCircle2, CircleDashed, Loader } from 'lucide-react'
import type { Category, Goal, Priority, Status } from '@/types'
import { Badge } from '@/components/ui/badge'
import { getStatus, isOverdue, PRIORITY_LABEL, STATUS_LABEL } from '@/lib/goals'
import { getIcon } from '@/lib/icons'
import { cn } from '@/lib/utils'

export const STATUS_COLOR: Record<Status | 'overdue', string> = {
  not_started: '#94a3b8',
  in_progress: '#6366f1',
  done: '#10b981',
  overdue: '#ef4444',
}

const statusStyle: Record<Status, string> = {
  not_started: 'bg-secondary text-muted-foreground',
  in_progress: 'bg-primary/15 text-primary',
  done: 'bg-success/15 text-success',
}
const statusIcon = { not_started: CircleDashed, in_progress: Loader, done: CheckCircle2 }

export function StatusBadge({ goal }: { goal: Pick<Goal, 'progress' | 'deadline'> }) {
  const s = getStatus(goal.progress)
  const Icon = statusIcon[s]
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge className={statusStyle[s]}><Icon className="size-3" />{STATUS_LABEL[s]}</Badge>
      {isOverdue(goal) && (
        <Badge className="bg-destructive/15 text-destructive"><AlertTriangle className="size-3" />Atrasado</Badge>
      )}
    </span>
  )
}

const prioStyle: Record<Priority, string> = {
  high: 'bg-destructive/15 text-destructive',
  medium: 'bg-warning/15 text-warning',
  low: 'bg-secondary text-muted-foreground',
}
export const PriorityBadge = ({ priority }: { priority: Priority }) => (
  <Badge className={prioStyle[priority]}>{PRIORITY_LABEL[priority]}</Badge>
)

export function CategoryChip({ category, className }: { category?: Category; className?: string }) {
  if (!category) return null
  const Icon = getIcon(category.icon)
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <span className="flex size-5 items-center justify-center rounded-md" style={{ backgroundColor: category.color + '26', color: category.color }}>
        <Icon className="size-3" />
      </span>
      {category.name}
    </span>
  )
}
