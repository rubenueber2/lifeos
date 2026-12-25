import { describe, expect, it } from 'vitest'
import type { Goal } from '@/types'
import {
  computeStats, EMPTY_FILTERS, filterGoals, getStatus, groupTimeline, isOverdue,
  progressByCategory, progressFromTasks, syncCompletion, upcomingGoals,
} from './goals'
import { DEFAULT_CATEGORIES } from './seed'

const mk = (o: Partial<Goal>): Goal => ({
  id: Math.random().toString(), planId: 'p', title: 'G', categoryId: 'cat-carreira', description: '',
  progress: 0, priority: 'medium', reward: '', notes: '', tasks: [], createdAt: '', ...o,
})
const TODAY = '2026-12-19'

describe('status', () => {
  it('deriva do progresso', () => {
    expect(getStatus(0)).toBe('not_started')
    expect(getStatus(1)).toBe('in_progress')
    expect(getStatus(99)).toBe('in_progress')
    expect(getStatus(100)).toBe('done')
  })
  it('atrasado só se prazo passou e não concluído', () => {
    expect(isOverdue(mk({ deadline: '2026-12-18', progress: 50 }), TODAY)).toBe(true)
    expect(isOverdue(mk({ deadline: '2026-12-18', progress: 100 }), TODAY)).toBe(false)
    expect(isOverdue(mk({ deadline: '2026-12-19', progress: 0 }), TODAY)).toBe(false)
    expect(isOverdue(mk({ progress: 0 }), TODAY)).toBe(false)
  })
})

describe('checklist', () => {
  it('calcula % das tarefas', () => {
    expect(progressFromTasks(mk({}))).toBeNull()
    const tasks = [{ id: '1', title: 'a', done: true }, { id: '2', title: 'b', done: false }, { id: '3', title: 'c', done: false }]
    expect(progressFromTasks(mk({ tasks }))).toBe(33)
  })
})

describe('estatísticas', () => {
  const goals = [
    mk({ progress: 100, deadline: '2026-01-01' }),
    mk({ progress: 50, deadline: '2026-01-01' }),
    mk({ progress: 0, deadline: '2027-01-01' }),
    mk({ progress: 0 }),
  ]
  it('conta status, atrasados e progresso geral', () => {
    const s = computeStats(goals, TODAY)
    expect(s).toMatchObject({ total: 4, done: 1, inProgress: 1, notStarted: 2, pending: 3, overdue: 1, progress: 38 })
  })
  it('lista vazia não quebra', () => expect(computeStats([], TODAY).progress).toBe(0))
  it('progresso por categoria', () => {
    const r = progressByCategory([mk({ progress: 100 }), mk({ progress: 50 })], DEFAULT_CATEGORIES)
    expect(r.find((c) => c.category.id === 'cat-carreira')).toMatchObject({ total: 2, done: 1, progress: 75 })
    expect(r.find((c) => c.category.id === 'cat-saude')).toMatchObject({ total: 0, progress: 0 })
  })
  it('próximos objetivos ignoram passados, concluídos e sem prazo', () => {
    const up = upcomingGoals([
      mk({ title: 'passado', deadline: '2026-01-01' }),
      mk({ title: 'feito', deadline: '2027-01-01', progress: 100 }),
      mk({ title: 'sem' }),
      mk({ title: 'B', deadline: '2028-01-01' }),
      mk({ title: 'A', deadline: '2027-06-01' }),
    ], 5, TODAY)
    expect(up.map((g) => g.title)).toEqual(['A', 'B'])
  })
})

describe('filtros', () => {
  const goals = [
    mk({ title: 'Casa', categoryId: 'cat-moradia', priority: 'high', progress: 20, deadline: '2020-01-01' }),
    mk({ title: 'Viagem', categoryId: 'cat-viagens', priority: 'low', progress: 100 }),
    mk({ title: 'Curso', categoryId: 'cat-educacao', priority: 'low', progress: 0 }),
  ]
  it('por categoria, status, prioridade e busca', () => {
    expect(filterGoals(goals, { ...EMPTY_FILTERS, categoryId: 'cat-viagens' }, TODAY)).toHaveLength(1)
    expect(filterGoals(goals, { ...EMPTY_FILTERS, status: 'done' }, TODAY)[0].title).toBe('Viagem')
    expect(filterGoals(goals, { ...EMPTY_FILTERS, status: 'overdue' }, TODAY)[0].title).toBe('Casa')
    expect(filterGoals(goals, { ...EMPTY_FILTERS, priority: 'low' }, TODAY)).toHaveLength(2)
    expect(filterGoals(goals, { ...EMPTY_FILTERS, search: 'cur' }, TODAY)[0].title).toBe('Curso')
  })
})

describe('timeline', () => {
  it('agrupa por mês e coloca sem prazo no fim', () => {
    const g = groupTimeline([
      mk({ title: 'x', deadline: '2027-03-10' }),
      mk({ title: 'y', deadline: '2026-05-01' }),
      mk({ title: 'z', deadline: '2027-03-20' }),
      mk({ title: 'w' }),
    ])
    expect(g.map((x) => x.key)).toEqual(['2026-05', '2027-03', 'sem-prazo'])
    expect(g[1].goals).toHaveLength(2)
  })
})

describe('syncCompletion', () => {
  it('preenche a data com hoje ao chegar a 100%', () => {
    expect(syncCompletion(mk({ progress: 100 }), '2026-12-19').completedAt).toBe('2026-12-19')
  })
  it('mantém a data escolhida pelo usuário', () => {
    expect(syncCompletion(mk({ progress: 100, completedAt: '2026-01-05' }), '2026-12-19').completedAt).toBe('2026-01-05')
  })
  it('remove a data quando o progresso cai abaixo de 100%', () => {
    expect(syncCompletion(mk({ progress: 80, completedAt: '2026-01-05' })).completedAt).toBeUndefined()
  })
})

import { starterGoals } from './seed'
describe('starterGoals', () => {
  it('cria objetivos dentro do período do plano e em categorias existentes', () => {
    const plan = { id: 'p', name: 'x', startYear: 2027, endYear: 2028 }
    const cats = [{ id: 'cat-saude', name: 'Saúde', color: '#000', icon: 'heart' }]
    const gs = starterGoals(plan, cats)
    expect(gs.length).toBeGreaterThan(0)
    for (const g of gs) {
      expect(g.planId).toBe('p')
      expect(cats.some((c) => c.id === g.categoryId)).toBe(true)
      expect(g.deadline! >= '2027-01-01' && g.deadline! <= '2028-12-31').toBe(true)
    }
  })
})
