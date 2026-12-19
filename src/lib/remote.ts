import type { AppData, Category, Goal, Plan, Priority } from '@/types'
import { normalizeProgress } from './goals'

/** Mapeamento AppData <-> linhas das tabelas, e diff para enviar só o que mudou. Funções puras. */
export type Table = 'plans' | 'categories' | 'goals'
export type Row = { id: string } & Record<string, unknown>
export type Rows = Record<Table, Row[]>
/** id -> JSON da linha, por tabela. É o "último estado conhecido do servidor". */
export type Snapshot = Record<Table, Record<string, string>>

export const TABLES: Table[] = ['plans', 'categories', 'goals']
export const emptySnapshot = (): Snapshot => ({ plans: {}, categories: {}, goals: {} })

const iso = (s: string): string => {
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}

export const toRows = (d: AppData): Rows => ({
  plans: d.plans.map((p, position) => ({ id: p.id, name: p.name, start_year: p.startYear, end_year: p.endYear, position })),
  categories: d.categories.map((c, position) => ({ id: c.id, name: c.name, color: c.color, icon: c.icon, position })),
  goals: d.goals.map((g) => ({
    id: g.id, plan_id: g.planId, category_id: g.categoryId, title: g.title, description: g.description,
    deadline: g.deadline ?? null, completed_at: g.completedAt ?? null, progress: g.progress, priority: g.priority,
    reward: g.reward, notes: g.notes,
    tasks: g.tasks.map((t) => ({ id: t.id, title: t.title, done: t.done })),
    created_at: iso(g.createdAt),
  })),
})

const byPosition = (a: Row, b: Row) => Number(a.position) - Number(b.position)

/** Retorna null se o servidor ainda não tem nenhum planejamento. */
export const fromRows = (rows: Rows, activePlanId?: string): AppData | null => {
  if (rows.plans.length === 0) return null
  const plans: Plan[] = [...rows.plans].sort(byPosition).map((r) => ({
    id: r.id, name: String(r.name), startYear: Number(r.start_year), endYear: Number(r.end_year),
  }))
  const categories: Category[] = [...rows.categories].sort(byPosition).map((r) => ({
    id: r.id, name: String(r.name), color: String(r.color), icon: String(r.icon),
  }))
  const goals: Goal[] = [...rows.goals]
    .sort((a, b) => iso(String(a.created_at)).localeCompare(iso(String(b.created_at))) || a.id.localeCompare(b.id))
    .map((r) => ({
      id: r.id, planId: String(r.plan_id), categoryId: String(r.category_id), title: String(r.title),
      description: String(r.description ?? ''),
      deadline: (r.deadline as string | null) ?? undefined,
      completedAt: (r.completed_at as string | null) ?? undefined,
      progress: normalizeProgress(Number(r.progress)),
      priority: r.priority as Priority,
      reward: String(r.reward ?? ''), notes: String(r.notes ?? ''),
      tasks: Array.isArray(r.tasks)
        ? (r.tasks as { id: string; title?: string; done?: boolean }[]).map((t) => ({ id: t.id, title: String(t.title ?? ''), done: t.done === true }))
        : [],
      createdAt: iso(String(r.created_at)),
    }))
  return {
    version: 1, plans, categories, goals,
    activePlanId: activePlanId && plans.some((p) => p.id === activePlanId) ? activePlanId : plans[0].id,
  }
}

export const snapshot = (rows: Rows): Snapshot => {
  const s = emptySnapshot()
  for (const t of TABLES) for (const r of rows[t]) s[t][r.id] = JSON.stringify(r)
  return s
}

export const sameSnapshot = (a: Snapshot, b: Snapshot): boolean => {
  for (const t of TABLES) {
    const ka = Object.keys(a[t]), kb = Object.keys(b[t])
    if (ka.length !== kb.length || ka.some((k) => a[t][k] !== b[t][k])) return false
  }
  return true
}

export interface Ops {
  upserts: Rows
  deletes: Record<Table, string[]>
}

export const diff = (rows: Rows, known: Snapshot): Ops => {
  const ops: Ops = { upserts: { plans: [], categories: [], goals: [] }, deletes: { plans: [], categories: [], goals: [] } }
  for (const t of TABLES) {
    const current = new Set<string>()
    for (const r of rows[t]) {
      current.add(r.id)
      if (known[t][r.id] !== JSON.stringify(r)) ops.upserts[t].push(r)
    }
    for (const id of Object.keys(known[t])) if (!current.has(id)) ops.deletes[t].push(id)
  }
  return ops
}

export const hasOps = (o: Ops): boolean => TABLES.some((t) => o.upserts[t].length > 0 || o.deletes[t].length > 0)

export type BootChoice = 'remote' | 'local' | 'empty' | 'conflict'

/** Decide com que dados o app abre logo após o login. */
export const decideInitial = (p: { local: AppData | null; known: Snapshot | null; remote: AppData | null }): BootChoice => {
  if (!p.remote) return p.local ? 'local' : 'empty'
  if (!p.local) return 'remote'
  if (p.known) return hasOps(diff(toRows(p.local), p.known)) ? 'local' : 'remote'
  return 'conflict'
}
