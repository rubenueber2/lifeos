import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptySnapshot, TABLES, type Ops, type Rows } from '@/lib/remote'
import { sampleData } from '@/lib/seed'
import { readKnown } from '@/lib/storage'
import { StoreProvider, useStore } from '@/store'
import { CloudSync } from '@/sync'

// "Servidor" em memória no lugar do Supabase
const server: Rows = { plans: [], categories: [], goals: [] }
let failing = false
vi.mock('@/lib/cloud', () => ({
  pushOps: async (_u: string, ops: Ops) => {
    if (failing) throw new Error('offline')
    for (const t of TABLES) {
      for (const r of ops.upserts[t]) {
        const i = server[t].findIndex((x) => x.id === r.id)
        const row = JSON.parse(JSON.stringify(r))
        if (i >= 0) server[t][i] = row; else server[t].push(row)
      }
    }
    for (const t of [...TABLES].reverse()) server[t] = server[t].filter((x) => !ops.deletes[t].includes(x.id))
  },
  pullRows: async () => {
    if (failing) throw new Error('offline')
    return JSON.parse(JSON.stringify(server)) as Rows
  },
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let store: ReturnType<typeof useStore>
const Probe = () => { store = useStore(); return null }

describe('CloudSync', () => {
  let root: Root
  const mount = async (initial = sampleData()) => {
    root = createRoot(document.createElement('div'))
    await act(async () => { root.render(<StoreProvider initial={initial}><Probe /><CloudSync userId="u1" /></StoreProvider>) })
  }
  const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    failing = false
    for (const t of TABLES) server[t] = []
  })
  afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers() })

  it('envia tudo na primeira vez e depois só as alterações', async () => {
    const d = sampleData()
    await mount(d)
    await tick(1000)
    expect(server.goals).toHaveLength(d.goals.length)
    expect(server.plans).toHaveLength(1)

    await act(async () => store.dispatch({ type: 'goal/delete', id: d.goals[0].id }))
    await tick(1000)
    expect(server.goals).toHaveLength(d.goals.length - 1)
    expect(server.goals.some((g) => g.id === d.goals[0].id)).toBe(false)

    await act(async () => store.dispatch({ type: 'goal/save', goal: { ...d.goals[1], title: 'Editado', progress: 100 } }))
    await tick(1000)
    const row = server.goals.find((g) => g.id === d.goals[1].id)!
    expect(row.title).toBe('Editado')
    expect(row.completed_at).not.toBeNull() // data de conclusão preenchida
  })

  it('traz mudanças feitas em outro aparelho', async () => {
    const d = sampleData()
    await mount(d)
    await tick(1000)
    const g = server.goals.find((x) => x.id === d.goals[2].id)!
    g.title = 'Mudou no celular'
    server.goals = server.goals.filter((x) => x.id !== d.goals[3].id)

    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    await tick(10)
    expect(store.data.goals.find((x) => x.id === d.goals[2].id)?.title).toBe('Mudou no celular')
    expect(store.data.goals.some((x) => x.id === d.goals[3].id)).toBe(false)
  })

  it('offline: guarda pendências e envia ao reconectar, sem perder a edição local', async () => {
    const d = sampleData()
    await mount(d)
    await tick(1000)

    failing = true
    await act(async () => store.dispatch({ type: 'goal/save', goal: { ...d.goals[0], title: 'Feito offline' } }))
    await tick(1000)
    expect(server.goals.find((x) => x.id === d.goals[0].id)?.title).not.toBe('Feito offline')

    failing = false
    await act(async () => { window.dispatchEvent(new Event('online')) })
    await tick(10)
    expect(server.goals.find((x) => x.id === d.goals[0].id)?.title).toBe('Feito offline')
    expect(store.data.goals.find((x) => x.id === d.goals[0].id)?.title).toBe('Feito offline')
    expect(readKnown('u1')).not.toEqual(emptySnapshot())
  })
})
