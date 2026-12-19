import type { Category, Goal, Priority, Status } from '@/types'
import { clamp, parseISO, todayISO } from './utils'

export const STATUS_LABEL: Record<Status, string> = {
  not_started: 'Não iniciado',
  in_progress: 'Em andamento',
  done: 'Concluído',
}
export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Baixa', medium: 'Média', high: 'Alta' }
export const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

/** Status é sempre derivado do percentual de progresso. */
export const getStatus = (progress: number): Status =>
  progress >= 100 ? 'done' : progress > 0 ? 'in_progress' : 'not_started'

/** Atrasado: tem prazo no passado e ainda não foi concluído. */
export const isOverdue = (g: Pick<Goal, 'deadline' | 'progress'>, today: string = todayISO()): boolean =>
  !!g.deadline && g.deadline < today && getStatus(g.progress) !== 'done'

/**
 * Mantém a data de conclusão coerente com o progresso:
 * 100% sem data → hoje; abaixo de 100% → sem data.
 */
export const syncCompletion = (g: Goal, today: string = todayISO()): Goal => {
  if (g.progress >= 100) return g.completedAt ? g : { ...g, completedAt: today }
  return g.completedAt ? { ...g, completedAt: undefined } : g
}

/** Progresso sugerido a partir do checklist (null se não houver tarefas). */
export const progressFromTasks = (g: Pick<Goal, 'tasks'>): number | null =>
  g.tasks.length === 0 ? null : Math.round((g.tasks.filter((t) => t.done).length / g.tasks.length) * 100)

export interface Filters {
  search: string
  categoryId: string // '' = todas
  status: '' | Status | 'overdue'
  priority: '' | Priority
}
export const EMPTY_FILTERS: Filters = { search: '', categoryId: '', status: '', priority: '' }

export const filterGoals = (goals: Goal[], f: Filters, today: string = todayISO()): Goal[] => {
  const q = f.search.trim().toLowerCase()
  return goals.filter((g) => {
    if (q && !(g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q))) return false
    if (f.categoryId && g.categoryId !== f.categoryId) return false
    if (f.priority && g.priority !== f.priority) return false
    if (f.status === 'overdue') return isOverdue(g, today)
    if (f.status && getStatus(g.progress) !== f.status) return false
    return true
  })
}

/** Ordena por prazo (sem prazo por último) e depois por prioridade. */
export const sortByDeadline = (goals: Goal[]): Goal[] =>
  [...goals].sort((a, b) => {
    if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1
    if (!a.deadline !== !b.deadline) return a.deadline ? -1 : 1
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  })

export interface Stats {
  total: number
  done: number
  inProgress: number
  notStarted: number
  /** Pendentes = ainda não concluídos (não iniciados + em andamento). */
  pending: number
  overdue: number
  progress: number
}

export const computeStats = (goals: Goal[], today: string = todayISO()): Stats => {
  const done = goals.filter((g) => getStatus(g.progress) === 'done').length
  const inProgress = goals.filter((g) => getStatus(g.progress) === 'in_progress').length
  const notStarted = goals.length - done - inProgress
  const overdue = goals.filter((g) => isOverdue(g, today)).length
  const progress = goals.length ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0
  return { total: goals.length, done, inProgress, notStarted, pending: goals.length - done, overdue, progress }
}

export interface CategoryProgress {
  category: Category
  total: number
  done: number
  progress: number
}

export const progressByCategory = (goals: Goal[], categories: Category[]): CategoryProgress[] =>
  categories.map((category) => {
    const gs = goals.filter((g) => g.categoryId === category.id)
    return {
      category,
      total: gs.length,
      done: gs.filter((g) => getStatus(g.progress) === 'done').length,
      progress: gs.length ? Math.round(gs.reduce((s, g) => s + g.progress, 0) / gs.length) : 0,
    }
  })

/** Próximos objetivos: não concluídos, com prazo futuro ou hoje, mais próximos primeiro. */
export const upcomingGoals = (goals: Goal[], limit = 5, today: string = todayISO()): Goal[] =>
  sortByDeadline(goals.filter((g) => g.deadline && g.deadline >= today && getStatus(g.progress) !== 'done')).slice(0, limit)

export const goalsPerYear = (goals: Goal[]): { year: string; concluidos: number; pendentes: number }[] => {
  const map = new Map<string, { done: number; pending: number }>()
  for (const g of goals) {
    if (!g.deadline) continue
    const y = g.deadline.slice(0, 4)
    const e = map.get(y) ?? { done: 0, pending: 0 }
    getStatus(g.progress) === 'done' ? e.done++ : e.pending++
    map.set(y, e)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, v]) => ({ year, concluidos: v.done, pendentes: v.pending }))
}

export interface TimelineGroup {
  key: string
  year: number | null
  month: number | null
  goals: Goal[]
}

/** Agrupa por ano/mês do prazo; objetivos sem prazo vão para um grupo final. */
export const groupTimeline = (goals: Goal[]): TimelineGroup[] => {
  const groups = new Map<string, TimelineGroup>()
  for (const g of sortByDeadline(goals)) {
    if (!g.deadline) continue
    const d = parseISO(g.deadline)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const grp = groups.get(key) ?? { key, year: d.getFullYear(), month: d.getMonth(), goals: [] }
    grp.goals.push(g)
    groups.set(key, grp)
  }
  const result = [...groups.values()]
  const noDate = goals.filter((g) => !g.deadline)
  if (noDate.length) result.push({ key: 'sem-prazo', year: null, month: null, goals: noDate })
  return result
}

export const normalizeProgress = (n: number): number => clamp(Math.round(Number.isFinite(n) ? n : 0), 0, 100)
