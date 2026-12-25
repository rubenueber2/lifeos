import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { EMPTY_FILTERS, type Filters } from '@/lib/goals'

export type Page = 'dashboard' | 'planning' | 'goals' | 'timeline' | 'settings'

interface UI {
  page: Page
  navigate: (p: Page) => void
  filters: Filters
  setFilters: (f: Filters) => void
  /** Vai para a lista de objetivos já filtrada. */
  showGoals: (f: Partial<Filters>) => void
  /** id do objetivo em edição, 'new' para criar, null fechado */
  editing: string | null
  /** Categoria pré-selecionada ao criar um objetivo novo. */
  newGoalCategory: string | null
  /** Abre o diálogo; `categoryId` só vale para 'new'. */
  openGoal: (id: string | 'new', categoryId?: string) => void
  closeGoal: () => void
}

const Ctx = createContext<UI | null>(null)

export function UIProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<Page>('dashboard')
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [editing, setEditing] = useState<string | null>(null)
  const [newGoalCategory, setNewGoalCategory] = useState<string | null>(null)

  const navigate = useCallback((p: Page) => { setPage(p); window.scrollTo({ top: 0 }) }, [])
  const showGoals = useCallback((f: Partial<Filters>) => { setFilters({ ...EMPTY_FILTERS, ...f }); navigate('goals') }, [navigate])

  const openGoal = useCallback((id: string | 'new', categoryId?: string) => {
    setNewGoalCategory(id === 'new' ? categoryId ?? null : null)
    setEditing(id)
  }, [])
  const closeGoal = useCallback(() => setEditing(null), [])

  const value = useMemo<UI>(
    () => ({ page, navigate, filters, setFilters, showGoals, editing, newGoalCategory, openGoal, closeGoal }),
    [page, navigate, filters, showGoals, editing, newGoalCategory, openGoal, closeGoal],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUI(): UI {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUI fora de <UIProvider>')
  return v
}
