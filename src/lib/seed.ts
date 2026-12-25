import type { AppData, Category, Goal, Plan } from '@/types'
import { uid } from './utils'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-carreira', name: 'Carreira', color: '#6366f1', icon: 'briefcase' },
  { id: 'cat-financas', name: 'Finanças e patrimônio', color: '#10b981', icon: 'wallet' },
  { id: 'cat-educacao', name: 'Educação', color: '#0ea5e9', icon: 'graduation' },
  { id: 'cat-familia', name: 'Família', color: '#ec4899', icon: 'users' },
  { id: 'cat-saude', name: 'Saúde', color: '#ef4444', icon: 'heart' },
  { id: 'cat-empreend', name: 'Empreendedorismo', color: '#f59e0b', icon: 'rocket' },
  { id: 'cat-viagens', name: 'Viagens', color: '#14b8a6', icon: 'plane' },
  { id: 'cat-moradia', name: 'Moradia e imigração', color: '#f97316', icon: 'home' },
  { id: 'cat-pessoal', name: 'Desenvolvimento pessoal', color: '#8b5cf6', icon: 'sparkles' },
]

export const defaultPlan = (): Plan => {
  const y = new Date().getFullYear()
  return { id: uid(), name: 'Meu planejamento', startYear: y + 1, endYear: y + 5 }
}

export const emptyData = (): AppData => {
  const plan = defaultPlan()
  return { version: 1, plans: [plan], categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })), goals: [], activePlanId: plan.id }
}

/** [título, categoria, progresso %, prazo ISO | undefined] — exemplos genéricos. */
type Row = [string, string, number, string | undefined]
const ROWS: Row[] = [
  ['Ser promovido a posição sênior', 'cat-carreira', 30, '2027-06-01'],
  ['Mudar para uma nova área de atuação', 'cat-carreira', 10, '2028-12-01'],
  ['Concluir uma certificação profissional', 'cat-educacao', 50, '2026-12-01'],
  ['Aprender um novo idioma (nível intermediário)', 'cat-educacao', 20, '2027-12-01'],
  ['Formar uma reserva de emergência', 'cat-financas', 60, '2026-12-31'],
  ['Começar a investir todo mês', 'cat-financas', 100, '2026-03-01'],
  ['Viagem em família nas férias', 'cat-familia', 0, '2027-07-01'],
  ['Praticar exercícios 3x por semana', 'cat-saude', 40, undefined],
  ['Lançar um projeto próprio', 'cat-empreend', 0, '2028-01-01'],
  ['Conhecer um novo país', 'cat-viagens', 0, '2029-01-01'],
  ['Comprar a casa própria', 'cat-moradia', 5, '2030-01-01'],
  ['Ler 12 livros por ano', 'cat-pessoal', 25, undefined],
]

/** Dados de exemplo genéricos. */
export const sampleData = (): AppData => {
  const plan: Plan = { id: uid(), name: 'Planejamento de exemplo', startYear: 2026, endYear: 2030 }
  const now = new Date().toISOString()
  const goals: Goal[] = ROWS.map(([title, categoryId, progress, deadline]) => ({
    id: uid(), planId: plan.id, title, categoryId, description: '', deadline, progress,
    priority: 'medium', reward: '', notes: '', tasks: [], createdAt: now,
  }))
  return { version: 1, plans: [plan], categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })), goals, activePlanId: plan.id }
}

/** Objetivos de partida (pt-BR) para quem acaba de criar a conta; prazos distribuídos dentro do período do plano. */
export const starterGoals = (plan: Plan, categories: Category[]): Goal[] => {
  const span = Math.max(0, plan.endYear - plan.startYear)
  const rows: [string, string, number][] = [
    ['Montar reserva de emergência (6 meses de despesas)', 'cat-financas', 0],
    ['Quitar dívidas e sair do cheque especial', 'cat-financas', 0],
    ['Fazer um curso ou certificação na minha área', 'cat-educacao', 1],
    ['Aprender inglês até o nível intermediário', 'cat-educacao', 2],
    ['Conseguir uma promoção ou nova oportunidade', 'cat-carreira', 2],
    ['Fazer check-up médico e exercícios 3x por semana', 'cat-saude', 0],
    ['Viagem em família', 'cat-viagens', 1],
    ['Comprar a casa própria / financiar o imóvel', 'cat-moradia', Math.min(span, 4)],
  ]
  const now = new Date().toISOString()
  return rows.map(([title, cat, offset]) => ({
    id: uid(), planId: plan.id, title,
    categoryId: categories.some((c) => c.id === cat) ? cat : categories[0].id,
    description: '', deadline: `${Math.min(plan.startYear + offset, plan.endYear)}-12-31`,
    progress: 0, priority: 'medium' as const, reward: '', notes: '', tasks: [], createdAt: now,
  }))
}
