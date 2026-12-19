import { describe, expect, it } from 'vitest'
import { sampleData } from './seed'
import { decideInitial, diff, emptySnapshot, fromRows, hasOps, sameSnapshot, snapshot, toRows } from './remote'

describe('remote rows', () => {
  it('ida e volta preserva os dados', () => {
    const d = sampleData()
    d.goals[0] = { ...d.goals[0], completedAt: '2026-01-02', progress: 100, tasks: [{ id: 't1', title: 'x', done: true }] }
    const back = fromRows(toRows(d), d.activePlanId)!
    expect(back.plans).toEqual(d.plans)
    expect(back.categories).toEqual(d.categories)
    expect(back.goals).toHaveLength(d.goals.length)
    expect(back.goals.find((g) => g.id === d.goals[0].id)).toEqual(d.goals[0])
    expect(back.activePlanId).toBe(d.activePlanId)
  })

  it('servidor vazio vira null', () => {
    expect(fromRows({ plans: [], categories: [], goals: [] })).toBeNull()
  })

  it('a ordem das chaves do jsonb não gera diferença', () => {
    const d = sampleData()
    d.goals[0].tasks = [{ id: 'a', title: 't', done: false }]
    const rows = toRows(d)
    const shuffled = JSON.parse(JSON.stringify(rows))
    shuffled.goals[0].tasks = [{ done: false, id: 'a', title: 't' }]
    const viaServer = toRows(fromRows(shuffled, d.activePlanId)!)
    expect(sameSnapshot(snapshot(viaServer), snapshot(rows))).toBe(true)
  })
})

describe('diff', () => {
  it('envia só o que mudou e apaga o que sumiu', () => {
    const d = sampleData()
    const known = snapshot(toRows(d))
    expect(hasOps(diff(toRows(d), known))).toBe(false)

    const edited = { ...d, goals: d.goals.slice(1).map((g, i) => (i === 0 ? { ...g, title: 'Outro' } : g)) }
    const ops = diff(toRows(edited), known)
    expect(ops.upserts.goals.map((r) => r.title)).toEqual(['Outro'])
    expect(ops.deletes.goals).toEqual([d.goals[0].id])
    expect(ops.upserts.plans).toHaveLength(0)
  })

  it('tudo é novo quando o servidor não conhece nada', () => {
    const d = sampleData()
    const ops = diff(toRows(d), emptySnapshot())
    expect(ops.upserts.goals).toHaveLength(d.goals.length)
    expect(ops.upserts.plans).toHaveLength(1)
  })
})

describe('decideInitial', () => {
  const local = sampleData()
  const remote = sampleData()
  const known = snapshot(toRows(local))
  it.each([
    ['conta vazia, sem dados locais', { local: null, known: null, remote: null }, 'empty'],
    ['conta vazia, com dados locais', { local, known: null, remote: null }, 'local'],
    ['aparelho novo', { local: null, known: null, remote }, 'remote'],
    ['aparelho conhecido sem pendências', { local, known, remote }, 'remote'],
    ['aparelho conhecido com edição pendente', { local: { ...local, goals: local.goals.slice(1) }, known, remote }, 'local'],
    ['dados locais antigos e conta com dados', { local, known: null, remote }, 'conflict'],
  ] as const)('%s', (_n, input, expected) => {
    expect(decideInitial({ local: input.local, known: input.known, remote: input.remote })).toBe(expected)
  })
})
