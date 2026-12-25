import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Goal, Priority } from '@/types'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { normalizeProgress, PRIORITY_LABEL, progressFromTasks, syncCompletion } from '@/lib/goals'
import { todayISO, uid } from '@/lib/utils'
import { useStore } from '@/store'
import { useUI } from '@/ui'
import { StatusBadge } from './badges'

/** Monta o diálogo sempre que `editing` muda, para reiniciar o formulário. */
export function GoalDialog() {
  const { editing, closeGoal } = useUI()
  return (
    <Dialog open={editing !== null} onOpenChange={(o) => !o && closeGoal()}>
      {editing !== null && <GoalForm key={editing} />}
    </Dialog>
  )
}

function GoalForm() {
  const { data, dispatch, activePlan } = useStore()
  const { editing, closeGoal, newGoalCategory } = useUI()
  const existing = data.goals.find((g) => g.id === editing)

  const [draft, setDraft] = useState<Goal>(
    () =>
      existing ?? {
        id: uid(), planId: activePlan.id, title: '', categoryId: data.categories.find((c) => c.id === newGoalCategory)?.id ?? data.categories[0]?.id ?? '', description: '',
        progress: 0, priority: 'medium', reward: '', notes: '', tasks: [], createdAt: new Date().toISOString(),
      },
  )
  const [newTask, setNewTask] = useState('')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setDraft((d) => ({ ...d, [k]: v }))

  /** Alterar o progresso também ajusta a data de conclusão (100% → hoje; menos → limpa). */
  const setProgress = (n: number) => setDraft((d) => syncCompletion({ ...d, progress: normalizeProgress(n) }))

  /** Escolher uma data conclui o objetivo; limpar a data reabre o objetivo. */
  const setCompletedAt = (date: string) =>
    setDraft((d) => {
      if (date) return { ...d, completedAt: date, progress: 100 }
      const p = progressFromTasks(d)
      return { ...d, completedAt: undefined, progress: d.progress >= 100 ? (p !== null && p < 100 ? p : 90) : d.progress }
    })

  /** Atualiza o checklist e, se houver tarefas, sincroniza o progresso. */
  const setTasks = (tasks: Goal['tasks']) =>
    setDraft((d) => {
      const next = { ...d, tasks }
      const p = progressFromTasks(next)
      return syncCompletion(p === null ? next : { ...next, progress: p })
    })

  const addTask = () => {
    const title = newTask.trim()
    if (!title) return
    setTasks([...draft.tasks, { id: uid(), title, done: false }])
    setNewTask('')
  }

  const doneCount = useMemo(() => draft.tasks.filter((t) => t.done).length, [draft.tasks])

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim()) return setError('Informe o nome do objetivo.')
    dispatch({ type: 'goal/save', goal: { ...draft, title: draft.title.trim(), deadline: draft.deadline || undefined } })
    closeGoal()
  }

  const remove = () => {
    dispatch({ type: 'goal/delete', id: draft.id })
    closeGoal()
  }

  return (
    <DialogContent
      title={existing ? 'Editar objetivo' : 'Novo objetivo'}
      description={`Planejamento: ${activePlan.name}`}
      // um toque fora do diálogo (comum no celular) não deve descartar o que foi digitado; Esc, X e Cancelar continuam fechando
      onInteractOutside={(e) => e.preventDefault()}
    >
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <Label htmlFor="g-title">Nome do objetivo *</Label>
            <Input id="g-title" autoFocus value={draft.title} onChange={(e) => { set('title', e.target.value); setError('') }} placeholder="Ex.: Certificação ISTQB" />
            {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="g-cat">Categoria</Label>
              <Select id="g-cat" value={draft.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="g-prio">Prioridade</Label>
              <Select id="g-prio" value={draft.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
                {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="g-deadline">Prazo (opcional)</Label>
              <Input id="g-deadline" type="date" value={draft.deadline ?? ''} onChange={(e) => set('deadline', e.target.value || undefined)} />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label htmlFor="g-progress" className="mb-0">Progresso</Label>
              <StatusBadge goal={draft} />
            </div>
            <div className="flex items-center gap-3">
              <input
                id="g-progress" type="range" min={0} max={100} step={5} value={draft.progress}
                onChange={(e) => setProgress(+e.target.value)}
                className="h-2 flex-1 cursor-pointer accent-[hsl(var(--primary))]"
              />
              <div className="relative w-20">
                <Input
                  aria-label="Percentual de progresso" type="number" min={0} max={100} value={draft.progress}
                  onChange={(e) => setProgress(+e.target.value)} className="pr-6 text-right"
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
              </div>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Status automático: 0% não iniciado · 1–99% em andamento · 100% concluído.
              {draft.tasks.length > 0 && ' Com checklist, o progresso acompanha as tarefas concluídas.'}
            </p>
          </div>

          <div className="rounded-lg border border-border p-3">
            <Label htmlFor="g-completed">Data de conclusão</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input id="g-completed" type="date" className="w-44" value={draft.completedAt ?? ''} onChange={(e) => setCompletedAt(e.target.value)} />
              {!draft.completedAt && (
                <Button variant="secondary" size="sm" onClick={() => setCompletedAt(todayISO())}>Concluir hoje</Button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Marque o dia em que concluiu este objetivo. Definir a data leva o progresso a 100%; limpar a data reabre o objetivo.
            </p>
          </div>

          <div>
            <Label htmlFor="g-desc">Descrição</Label>
            <Textarea id="g-desc" value={draft.description} onChange={(e) => set('description', e.target.value)} />
          </div>

          <div className="rounded-lg border border-border p-3">
            <div className="mb-2 flex items-center justify-between">
              <Label className="mb-0">Plano de ação (checklist)</Label>
              {draft.tasks.length > 0 && <span className="text-xs text-muted-foreground">{doneCount}/{draft.tasks.length} concluídas</span>}
            </div>
            <ul className="space-y-1">
              {draft.tasks.map((t) => (
                <li key={t.id} className="group flex items-center gap-2 rounded-md px-1 py-1 hover:bg-accent/50">
                  <Checkbox
                    aria-label={`Concluir tarefa ${t.title}`} checked={t.done}
                    onCheckedChange={(c) => setTasks(draft.tasks.map((x) => (x.id === t.id ? { ...x, done: c === true } : x)))}
                  />
                  <input
                    aria-label="Título da tarefa" value={t.title}
                    onChange={(e) => setDraft((d) => ({ ...d, tasks: d.tasks.map((x) => (x.id === t.id ? { ...x, title: e.target.value } : x)) }))}
                    className={`min-w-0 flex-1 bg-transparent text-sm focus:outline-none ${t.done ? 'text-muted-foreground line-through' : ''}`}
                  />
                  <button
                    type="button" aria-label={`Remover tarefa ${t.title}`} onClick={() => setTasks(draft.tasks.filter((x) => x.id !== t.id))}
                    className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input
                value={newTask} placeholder="Adicionar tarefa…" aria-label="Nova tarefa"
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTask() } }}
              />
              <Button variant="secondary" onClick={addTask} aria-label="Adicionar tarefa"><Plus />Adicionar</Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="g-reward">Recompensa pela conquista</Label>
              <Input id="g-reward" value={draft.reward} onChange={(e) => set('reward', e.target.value)} placeholder="Ex.: jantar especial" />
            </div>
            <div>
              <Label htmlFor="g-notes">Anotações</Label>
              <Textarea id="g-notes" className="min-h-[36px]" rows={1} value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
          <div>
            {existing && (confirmDelete ? (
              <span className="flex items-center gap-2">
                <Button variant="destructive" size="sm" onClick={remove}>Confirmar exclusão</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
              </span>
            ) : (
              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 />Excluir
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={closeGoal}>Cancelar</Button>
            <Button type="submit">{existing ? 'Salvar alterações' : 'Criar objetivo'}</Button>
          </div>
        </div>
      </form>
    </DialogContent>
  )
}

