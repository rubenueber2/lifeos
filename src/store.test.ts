import { describe, expect, it } from 'vitest'
import { reducer } from './store'
import { sampleData } from './lib/seed'
import type { AppData, Goal } from '@/types'
import { normalizeData, parseImport } from './lib/storage'

const base = () => sampleData()
const newGoal = (planId: string): Goal => ({
  id: 'new', planId, title: 'Novo', categoryId: 'cat-saude', description: '', progress: 150,
  priority: 'high', reward: '', notes: '', tasks: [], createdAt: '',
})

describe('reducer', () => {
  it('cria, edita e exclui objetivos (progresso limitado a 0–100)', () => {
    let s = base()
    const n = s.goals.length
    s = reducer(s, { type: 'goal/save', goal: newGoal(s.activePlanId) })
    expect(s.goals).toHaveLength(n + 1)
    expect(s.goals.find((g) => g.id === 'new')!.progress).toBe(100)
    s = reducer(s, { type: 'goal/save', goal: { ...newGoal(s.activePlanId), title: 'Editado', progress: 10 } })
    expect(s.goals).toHaveLength(n + 1)
    expect(s.goals.find((g) => g.id === 'new')!.title).toBe('Editado')
    s = reducer(s, { type: 'goal/delete', id: 'new' })
    expect(s.goals).toHaveLength(n)
  })

  it('novo plano vira ativo; excluir plano remove seus objetivos', () => {
    let s = base()
    const first = s.activePlanId
    s = reducer(s, { type: 'plan/save', plan: { id: 'p2', name: '2027–2031', startYear: 2027, endYear: 2031 } })
    expect(s.activePlanId).toBe('p2')
    s = reducer(s, { type: 'goal/save', goal: newGoal('p2') })
    s = reducer(s, { type: 'plan/delete', id: 'p2' })
    expect(s.activePlanId).toBe(first)
    expect(s.goals.some((g) => g.planId === 'p2')).toBe(false)
  })

  it('não exclui o último plano', () => {
    const s = base()
    expect(reducer(s, { type: 'plan/delete', id: s.activePlanId }).plans).toHaveLength(1)
  })

  it('categoria em uso não pode ser excluída; sem uso pode', () => {
    let s = base()
    s = reducer(s, { type: 'category/save', category: { id: 'sem-uso', name: 'Sem uso', color: '#000', icon: 'star' } })
    const before = s.categories.length
    s = reducer(s, { type: 'category/delete', id: 'cat-carreira' })
    expect(s.categories).toHaveLength(before)
    s = reducer(s, { type: 'category/delete', id: 'sem-uso' })
    expect(s.categories).toHaveLength(before - 1)
    s = reducer(s, { type: 'category/save', category: { id: 'x', name: 'Hobby', color: '#fff', icon: 'music' } })
    expect(s.categories.at(-1)!.name).toBe('Hobby')
  })

  it('limpar dados cria plano vazio', () => {
    const s = reducer(base(), { type: 'data/clear' })
    expect(s.goals).toHaveLength(0)
    expect(s.plans).toHaveLength(1)
  })
})

describe('normalizeData', () => {
  it('completa campos ausentes em dados antigos ou editados à mão', () => {
    const raw = {
      version: 1, activePlanId: 'x', categories: [],
      plans: [{ id: 'x', name: 'X', startYear: 2024, endYear: 2025 }],
      goals: [{ id: 'g', planId: 'x', title: 'A', categoryId: 'nope', progress: 50, priority: 'zzz' }, { id: 'h', planId: 'orfao' }],
    } as unknown as AppData
    const d = normalizeData(raw)
    expect(d.categories.length).toBeGreaterThan(0)
    expect(d.goals).toHaveLength(1)
    expect(d.goals[0]).toMatchObject({ tasks: [], priority: 'medium', categoryId: d.categories[0].id, progress: 50 })
  })
})

describe('parseImport', () => {
  it('aceita um backup exportado e rejeita lixo', () => {
    const d = sampleData()
    expect(parseImport(JSON.stringify(d))?.goals).toHaveLength(d.goals.length)
    expect(parseImport('não é json')).toBeNull()
    expect(parseImport('{"version":2}')).toBeNull()
  })
})
