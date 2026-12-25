import { describe, expect, it } from 'vitest'
import { goalsToCsv } from './export'
import { sampleData } from './seed'

describe('goalsToCsv', () => {
  it('usa ; como separador, BOM e uma linha por objetivo', () => {
    const d = sampleData()
    const lines = goalsToCsv(d).trimEnd().split('\r\n')
    expect(goalsToCsv(d).startsWith('\uFEFF')).toBe(true)
    expect(lines).toHaveLength(d.goals.length + 1)
    expect(lines[0]).toContain('Objetivo;Prioridade')
  })

  it('escapa aspas, ponto e vírgula, quebras de linha e fórmulas', () => {
    const d = sampleData()
    d.goals = [{ ...d.goals[0], title: '=SOMA(A1)', description: 'a;b "c"\nd' }]
    const csv = goalsToCsv(d)
    expect(csv).toContain("'=SOMA(A1)")
    expect(csv).toContain('"a;b ""c""\nd"')
  })
})
