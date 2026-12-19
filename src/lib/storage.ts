import type { AppData, Goal, Priority } from '@/types'
import { normalizeProgress } from './goals'
import type { Snapshot } from './remote'
import { DEFAULT_CATEGORIES, sampleData } from './seed'

export const STORAGE_KEY = 'lifeos:data:v1'
export const THEME_KEY = 'lifeos:theme'

const isValid = (d: unknown): d is AppData => {
  const x = d as AppData
  return !!x && x.version === 1 && Array.isArray(x.plans) && x.plans.length > 0 &&
    Array.isArray(x.categories) && Array.isArray(x.goals) && typeof x.activePlanId === 'string'
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high']
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const isoDate = (v: unknown): string | undefined => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)

/** Completa campos ausentes e descarta lixo, para dados antigos/editados à mão não quebrarem a UI. */
export const normalizeData = (d: AppData): AppData => {
  const plans = d.plans.filter((p) => p && typeof p.id === 'string')
  const categories = d.categories.filter((c) => c && typeof c.id === 'string')
  if (categories.length === 0) categories.push(...DEFAULT_CATEGORIES.map((c) => ({ ...c })))
  const planIds = new Set(plans.map((p) => p.id))
  const goals = d.goals
    .filter((g): g is Goal => !!g && typeof g.id === 'string' && planIds.has(g.planId))
    .map((g): Goal => {
      const progress = normalizeProgress(Number(g.progress))
      return {
        id: g.id,
        planId: g.planId,
        title: str(g.title, 'Sem título'),
        categoryId: categories.some((c) => c.id === g.categoryId) ? g.categoryId : categories[0].id,
        description: str(g.description),
        deadline: isoDate(g.deadline),
        completedAt: progress >= 100 ? isoDate(g.completedAt) : undefined,
        progress,
        priority: PRIORITIES.includes(g.priority) ? g.priority : 'medium',
        reward: str(g.reward),
        notes: str(g.notes),
        tasks: Array.isArray(g.tasks)
          ? g.tasks.filter((t) => t && typeof t.id === 'string').map((t) => ({ id: t.id, title: str(t.title), done: t.done === true }))
          : [],
        createdAt: str(g.createdAt, new Date().toISOString()),
      }
    })
  return { ...d, plans, categories, goals }
}

/** Valida e normaliza o conteúdo de um arquivo exportado. Retorna null se for inválido. */
export const parseImport = (text: string): AppData | null => {
  try {
    const parsed = JSON.parse(text)
    if (!isValid(parsed)) return null
    const data = normalizeData(parsed)
    if (data.plans.length === 0) return null
    if (!data.plans.some((p) => p.id === data.activePlanId)) data.activePlanId = data.plans[0].id
    return data
  } catch { return null }
}

export const loadData = (): AppData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (isValid(parsed)) {
        const data = normalizeData(parsed)
        if (data.plans.length === 0) return sampleData()
        if (!data.plans.some((p) => p.id === data.activePlanId)) data.activePlanId = data.plans[0].id
        return data
      }
    }
  } catch { /* dados corrompidos ou storage indisponível */ }
  return sampleData()
}

/** Dados salvos neste navegador, ou null se nunca houve (sem cair no exemplo). */
export const readLocal = (): AppData | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? parseImport(raw) : null
  } catch { return null }
}
export const clearLocal = (): void => { try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ } }

const syncKey = (userId: string) => `lifeos:sync:${userId}`
export const readKnown = (userId: string): Snapshot | null => {
  try {
    const s = JSON.parse(localStorage.getItem(syncKey(userId)) ?? 'null')
    return s && s.plans && s.categories && s.goals ? s : null
  } catch { return null }
}
export const writeKnown = (userId: string, snap: Snapshot): void => {
  try { localStorage.setItem(syncKey(userId), JSON.stringify(snap)) } catch { /* ignore */ }
}
export const clearKnown = (userId: string): void => { try { localStorage.removeItem(syncKey(userId)) } catch { /* ignore */ } }

export const saveData = (data: AppData): void => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* quota/privado */ }
}
