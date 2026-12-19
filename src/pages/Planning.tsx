import { useRef, useState } from 'react'
import { Check, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import type { Category, Plan } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { PageHeader } from '@/components/layout/AppShell'
import { computeStats, progressByCategory } from '@/lib/goals'
import { CATEGORY_COLORS, getIcon, ICONS } from '@/lib/icons'
import { parseImport } from '@/lib/storage'
import { cn, todayISO, uid } from '@/lib/utils'
import { useStore } from '@/store'
import { useUI } from '@/ui'

export function Planning() {
  const { data, dispatch, activePlan } = useStore()
  const { showGoals, openGoal } = useUI()
  const [planDlg, setPlanDlg] = useState<Plan | 'new' | null>(null)
  const [catDlg, setCatDlg] = useState<Category | 'new' | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)

  const catStats = progressByCategory(data.goals.filter((g) => g.planId === activePlan.id), data.categories)

  return (
    <>
      <PageHeader title="Planejamento de vida" subtitle="Defina períodos e organize seus objetivos em categorias." />

      <section aria-labelledby="h-plans">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="h-plans" className="text-base font-semibold">Períodos</h2>
          <Button size="sm" onClick={() => setPlanDlg('new')}><Plus />Novo planejamento</Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.plans.map((p) => {
            const st = computeStats(data.goals.filter((g) => g.planId === p.id))
            const active = p.id === activePlan.id
            return (
              <Card key={p.id} className={cn('p-4', active && 'border-primary/60 ring-1 ring-primary/30')}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="text-xs text-muted-foreground">{p.startYear}–{p.endYear} · {st.total} objetivos</p>
                  </div>
                  {active && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">Ativo</span>}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Progress value={st.progress} />
                  <span className="text-xs font-semibold tabular-nums">{st.progress}%</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {!active && <Button size="sm" variant="secondary" onClick={() => dispatch({ type: 'plan/select', id: p.id })}><Check />Ativar</Button>}
                  <Button size="sm" variant="ghost" aria-label={`Editar ${p.name}`} onClick={() => setPlanDlg(p)}><Pencil />Editar</Button>
                  {data.plans.length > 1 && (confirm === p.id ? (
                    <Button size="sm" variant="destructive" onClick={() => { dispatch({ type: 'plan/delete', id: p.id }); setConfirm(null) }}>
                      Excluir com {st.total} objetivos?
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" aria-label={`Excluir ${p.name}`} className="text-destructive hover:text-destructive" onClick={() => setConfirm(p.id)}><Trash2 /></Button>
                  ))}
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="h-cats" className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="h-cats" className="text-base font-semibold">Categorias <span className="font-normal text-muted-foreground">· {activePlan.name}</span></h2>
          <Button size="sm" onClick={() => setCatDlg('new')}><Plus />Nova categoria</Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {catStats.map(({ category: c, total, progress }) => {
            const Icon = getIcon(c.icon)
            const inUseAnywhere = data.goals.some((g) => g.categoryId === c.id)
            return (
              <Card key={c.id} className="p-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg" style={{ backgroundColor: c.color + '26', color: c.color }}><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">{c.name}</h3>
                    <p className="text-xs text-muted-foreground">{total} objetivos</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{progress}%</span>
                </div>
                <Progress value={progress} color={c.color} className="mt-3" />
                <div className="mt-3 flex gap-1">
                  <Button size="sm" variant="secondary" disabled={total === 0} onClick={() => showGoals({ categoryId: c.id })}>Ver objetivos</Button>
                  <Button size="sm" variant="outline" aria-label={`Novo objetivo em ${c.name}`} onClick={() => openGoal('new', c.id)}><Plus />Novo</Button>
                  <Button size="sm" variant="ghost" aria-label={`Editar categoria ${c.name}`} onClick={() => setCatDlg(c)}><Pencil /></Button>
                  <Button
                    size="sm" variant="ghost" className="text-destructive hover:text-destructive" aria-label={`Excluir categoria ${c.name}`}
                    disabled={inUseAnywhere || data.categories.length <= 1}
                    title={inUseAnywhere ? 'Categoria em uso por objetivos — mova ou exclua os objetivos primeiro.' : 'Excluir categoria'}
                    onClick={() => dispatch({ type: 'category/delete', id: c.id })}
                  ><Trash2 /></Button>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="h-data" className="mt-8">
        <Card>
          <CardHeader><CardTitle id="h-data">Dados</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-xs text-muted-foreground">Tudo é salvo neste navegador. Use exportar/importar para levar seus dados a outro aparelho. Importar, exemplo e limpar substituem todos os dados atuais.</p>
            <BackupActions />
            <DataAction label="Carregar exemplo" confirmText="Substituir tudo pelo exemplo?" onConfirm={() => dispatch({ type: 'data/sample' })} />
            <DataAction label="Limpar tudo" confirmText="Apagar todos os dados?" destructive onConfirm={() => dispatch({ type: 'data/clear' })} />
          </CardContent>
        </Card>
      </section>

      <Dialog open={planDlg !== null} onOpenChange={(o) => !o && setPlanDlg(null)}>
        {planDlg && <PlanForm key={typeof planDlg === 'string' ? 'new' : planDlg.id} plan={planDlg === 'new' ? null : planDlg} onClose={() => setPlanDlg(null)} />}
      </Dialog>
      <Dialog open={catDlg !== null} onOpenChange={(o) => !o && setCatDlg(null)}>
        {catDlg && <CategoryForm key={typeof catDlg === 'string' ? 'new' : catDlg.id} category={catDlg === 'new' ? null : catDlg} onClose={() => setCatDlg(null)} />}
      </Dialog>
    </>
  )
}

function BackupActions() {
  const { data, dispatch } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `lifeos-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Backup exportado.')
  }

  const importData = async (file: File | undefined) => {
    if (!file) return
    const parsed = parseImport(await file.text())
    if (!parsed) return setMsg('Arquivo inválido: use um backup exportado pelo LifeOS.')
    dispatch({ type: 'data/replace', data: parsed })
    setMsg(`Importado: ${parsed.goals.length} objetivos.`)
  }

  return (
    <>
      {msg && <span role="status" className="text-xs text-muted-foreground">{msg}</span>}
      <Button size="sm" variant="secondary" onClick={exportData}><Download />Exportar</Button>
      <Button size="sm" variant="secondary" onClick={() => input.current?.click()}><Upload />Importar</Button>
      <input ref={input} type="file" accept="application/json,.json" aria-label="Arquivo de backup" className="hidden"
        onChange={(e) => { void importData(e.target.files?.[0]); e.target.value = '' }} />
    </>
  )
}

function DataAction({ label, confirmText, onConfirm, destructive }: { label: string; confirmText: string; onConfirm: () => void; destructive?: boolean }) {
  const [ask, setAsk] = useState(false)
  return ask ? (
    <span className="flex items-center gap-1">
      <Button size="sm" variant="destructive" onClick={() => { onConfirm(); setAsk(false) }}>{confirmText}</Button>
      <Button size="sm" variant="ghost" onClick={() => setAsk(false)}>Cancelar</Button>
    </span>
  ) : (
    <Button size="sm" variant={destructive ? 'outline' : 'secondary'} onClick={() => setAsk(true)}>{label}</Button>
  )
}

function PlanForm({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const { dispatch } = useStore()
  const y = new Date().getFullYear()
  const [name, setName] = useState(plan?.name ?? '')
  const [start, setStart] = useState(plan?.startYear ?? y + 1)
  const [end, setEnd] = useState(plan?.endYear ?? y + 5)
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Informe um nome.')
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1900 || end > 2200) return setError('Informe anos válidos.')
    if (end < start) return setError('O ano final deve ser igual ou posterior ao inicial.')
    dispatch({ type: 'plan/save', plan: { id: plan?.id ?? uid(), name: name.trim(), startYear: start, endYear: end } })
    onClose()
  }

  return (
    <DialogContent title={plan ? 'Editar planejamento' : 'Novo planejamento'} description="Escolha um nome e o período, por exemplo 2027–2031." className="max-w-md">
      <form onSubmit={submit} className="space-y-4 p-5">
        <div>
          <Label htmlFor="p-name">Nome</Label>
          <Input id="p-name" autoFocus value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="Ex.: Próximos 5 anos" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label htmlFor="p-start">Ano inicial</Label><Input id="p-start" type="number" value={start} onChange={(e) => setStart(+e.target.value)} /></div>
          <div><Label htmlFor="p-end">Ano final</Label><Input id="p-end" type="number" value={end} onChange={(e) => setEnd(+e.target.value)} /></div>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit">{plan ? 'Salvar' : 'Criar planejamento'}</Button>
        </div>
      </form>
    </DialogContent>
  )
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const { dispatch } = useStore()
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0])
  const [icon, setIcon] = useState(category?.icon ?? 'target')
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Informe um nome.')
    dispatch({ type: 'category/save', category: { id: category?.id ?? uid(), name: name.trim(), color, icon } })
    onClose()
  }

  return (
    <DialogContent title={category ? 'Editar categoria' : 'Nova categoria'} className="max-w-md">
      <form onSubmit={submit} className="space-y-4 p-5">
        <div>
          <Label htmlFor="c-name">Nome</Label>
          <Input id="c-name" autoFocus value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="Ex.: Hobbies" />
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </div>
        <div>
          <Label>Cor</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={color === c} onClick={() => setColor(c)}
                className={cn('size-7 rounded-full ring-offset-2 ring-offset-popover transition', color === c && 'ring-2 ring-foreground')} style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        <div>
          <Label>Ícone</Label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(ICONS).map(([key, Icon]) => (
              <button
                key={key} type="button" aria-label={`Ícone ${key}`} aria-pressed={icon === key} onClick={() => setIcon(key)}
                className={cn('flex size-9 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent', icon === key && 'border-primary bg-accent text-accent-foreground')}
              ><Icon className="size-4" /></button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit">{category ? 'Salvar' : 'Criar categoria'}</Button>
        </div>
      </form>
    </DialogContent>
  )
}
