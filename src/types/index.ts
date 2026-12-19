export type Priority = 'low' | 'medium' | 'high'
export type Status = 'not_started' | 'in_progress' | 'done'

export interface Task {
  id: string
  title: string
  done: boolean
}

export interface Goal {
  id: string
  planId: string
  title: string
  categoryId: string
  description: string
  /** ISO date (YYYY-MM-DD). Optional. */
  deadline?: string
  /** ISO date (YYYY-MM-DD) em que o usuário marcou o objetivo como concluído. Só existe com progresso 100. */
  completedAt?: string
  /** 0–100 */
  progress: number
  priority: Priority
  reward: string
  notes: string
  tasks: Task[]
  createdAt: string
}

export interface Category {
  id: string
  name: string
  color: string
  /** key de ICONS em lib/icons.ts */
  icon: string
}

export interface Plan {
  id: string
  name: string
  startYear: number
  endYear: number
}

export interface AppData {
  version: 1
  plans: Plan[]
  categories: Category[]
  goals: Goal[]
  activePlanId: string
}
