import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { AppData, Category, Goal, Plan } from '@/types'
import { loadData, saveData } from '@/lib/storage'
import { emptyData, sampleData, starterGoals } from '@/lib/seed'
import { normalizeProgress, syncCompletion } from '@/lib/goals'

export type Action =
  | { type: 'goal/save'; goal: Goal }
  | { type: 'goal/delete'; id: string }
  | { type: 'goal/addStarters' }
  | { type: 'plan/save'; plan: Plan }
  | { type: 'plan/delete'; id: string }
  | { type: 'plan/select'; id: string }
  | { type: 'category/save'; category: Category }
  | { type: 'category/delete'; id: string }
  | { type: 'data/clear' }
  | { type: 'data/sample' }
  | { type: 'data/replace'; data: AppData }

const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [...list, item]

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'goal/save':
      return { ...state, goals: upsert(state.goals, syncCompletion({ ...action.goal, progress: normalizeProgress(action.goal.progress) })) }
    case 'goal/addStarters': {
      const plan = state.plans.find((p) => p.id === state.activePlanId) ?? state.plans[0]
      return state.categories.length === 0 ? state : { ...state, goals: [...state.goals, ...starterGoals(plan, state.categories)] }
    }
    case 'goal/delete':
      return { ...state, goals: state.goals.filter((g) => g.id !== action.id) }
    case 'plan/save': {
      const isNew = !state.plans.some((p) => p.id === action.plan.id)
      return { ...state, plans: upsert(state.plans, action.plan), activePlanId: isNew ? action.plan.id : state.activePlanId }
    }
    case 'plan/delete': {
      if (state.plans.length <= 1) return state
      const plans = state.plans.filter((p) => p.id !== action.id)
      return {
        ...state,
        plans,
        goals: state.goals.filter((g) => g.planId !== action.id),
        activePlanId: state.activePlanId === action.id ? plans[0].id : state.activePlanId,
      }
    }
    case 'plan/select':
      return state.plans.some((p) => p.id === action.id) ? { ...state, activePlanId: action.id } : state
    case 'category/save':
      return { ...state, categories: upsert(state.categories, action.category) }
    case 'category/delete': {
      const inUse = state.goals.some((g) => g.categoryId === action.id)
      if (inUse || state.categories.length <= 1) return state
      return { ...state, categories: state.categories.filter((c) => c.id !== action.id) }
    }
    case 'data/clear':
      return emptyData()
    case 'data/sample':
      return sampleData()
    case 'data/replace':
      return action.data
    default:
      return state
  }
}

interface Ctx {
  data: AppData
  dispatch: React.Dispatch<Action>
  activePlan: Plan
  planGoals: Goal[]
}

const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: AppData }) {
  const [data, dispatch] = useReducer(reducer, initial, (i) => i ?? loadData())

  useEffect(() => { saveData(data) }, [data])

  const value = useMemo<Ctx>(() => {
    const activePlan = data.plans.find((p) => p.id === data.activePlanId) ?? data.plans[0]
    return { data, dispatch, activePlan, planGoals: data.goals.filter((g) => g.planId === activePlan.id) }
  }, [data])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore deve ser usado dentro de <StoreProvider>')
  return ctx
}
