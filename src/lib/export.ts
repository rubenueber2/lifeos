import type { AppData } from '@/types'
import { getStatus, PRIORITY_LABEL, STATUS_LABEL } from './goals'
import { formatDate } from './utils'

/** Escapa um campo CSV; também neutraliza fórmulas (=, +, -, @) que o Excel executaria. */
const cell = (v: string | number): string => {
  let s = String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * CSV no padrão brasileiro: separador ";" e BOM UTF-8, para o Excel em português abrir acentos e colunas corretamente.
 */
export const goalsToCsv = (data: AppData): string => {
  const head = ['Planejamento', 'Categoria', 'Objetivo', 'Prioridade', 'Status', 'Progresso (%)', 'Prazo', 'Concluído em', 'Tarefas concluídas', 'Total de tarefas', 'Recompensa', 'Descrição', 'Anotações']
  const rows = data.goals.map((g) => [
    data.plans.find((p) => p.id === g.planId)?.name ?? '',
    data.categories.find((c) => c.id === g.categoryId)?.name ?? '',
    g.title,
    PRIORITY_LABEL[g.priority],
    STATUS_LABEL[getStatus(g.progress)],
    g.progress,
    g.deadline ? formatDate(g.deadline) : '',
    g.completedAt ? formatDate(g.completedAt) : '',
    g.tasks.filter((t) => t.done).length,
    g.tasks.length,
    g.reward,
    g.description,
    g.notes,
  ])
  return '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n'
}

export const downloadFile = (name: string, content: string, mime: string): void => {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
