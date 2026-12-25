import { useState } from 'react'
import { Download, FileSpreadsheet, LogOut, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { PageHeader } from '@/components/layout/AppShell'
import { LegalDialog, type LegalKind } from '@/features/Legal'
import { useAuth } from '@/auth'
import { downloadFile, goalsToCsv } from '@/lib/export'
import { supabase } from '@/lib/supabase'
import { todayISO } from '@/lib/utils'
import { useStore } from '@/store'

const MIN_PASSWORD = 8
const CONFIRM_WORD = 'EXCLUIR'

export function Settings() {
  const { data } = useStore()
  const { user, logout, deleteAccount } = useAuth()
  const [legal, setLegal] = useState<LegalKind | null>(null)

  return (
    <>
      <PageHeader title="Conta" subtitle="Seus dados, sua senha e privacidade." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Acesso</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">
              {user ? <>Conectado como <b className="break-all">{user.email}</b>.</> : 'Modo local: os dados ficam só neste aparelho, protegidos por senha.'}
            </p>
            <Button variant="outline" onClick={logout}><LogOut />Sair</Button>
            {user && <ChangePassword />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Meus dados</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Baixe uma cópia de todos os seus planejamentos e objetivos.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => downloadFile(`lifeos-backup-${todayISO()}.json`, JSON.stringify(data, null, 2), 'application/json')}>
                <Download />Backup (JSON)
              </Button>
              <Button variant="secondary" onClick={() => downloadFile(`lifeos-objetivos-${todayISO()}.csv`, goalsToCsv(data), 'text/csv;charset=utf-8')}>
                <FileSpreadsheet />Planilha (CSV/Excel)
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Para restaurar um backup, use Planejamento → Dados → Importar.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Privacidade</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setLegal('terms')}>Termos de Uso</Button>
            <Button variant="ghost" size="sm" onClick={() => setLegal('privacy')}>Política de Privacidade</Button>
          </CardContent>
        </Card>

        {deleteAccount && (
          <Card className="border-destructive/40">
            <CardHeader><CardTitle className="text-destructive">Excluir minha conta</CardTitle></CardHeader>
            <CardContent><DeleteAccount onDelete={deleteAccount} /></CardContent>
          </Card>
        )}
      </div>
      <LegalDialog kind={legal} onClose={() => setLegal(null)} />
    </>
  )
}

function ChangePassword() {
  const [pwd, setPwd] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || busy) return
    if (pwd.length < MIN_PASSWORD) return setMsg({ ok: false, text: `A senha precisa ter ao menos ${MIN_PASSWORD} caracteres.` })
    setBusy(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: pwd })
      if (error) setMsg({ ok: false, text: /same password/i.test(error.message) ? 'A nova senha deve ser diferente da atual.' : error.message })
      else { setMsg({ ok: true, text: 'Senha alterada.' }); setPwd('') }
    } catch {
      setMsg({ ok: false, text: 'Sem conexão com o servidor. Tente novamente.' })
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-2 border-t border-border pt-4">
      <Label htmlFor="s-pwd">Nova senha</Label>
      <div className="flex gap-2">
        <Input id="s-pwd" type="password" autoComplete="new-password" value={pwd} onChange={(e) => { setPwd(e.target.value); setMsg(null) }} />
        <Button type="submit" variant="secondary" disabled={busy}>Alterar</Button>
      </div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'text-xs text-success' : 'text-xs text-destructive'}>{msg.text}</p>}
    </form>
  )
}

function DeleteAccount({ onDelete }: { onDelete: () => Promise<string | null> }) {
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true); setError('')
    try { setError((await onDelete()) ?? '') } catch { setError('Não foi possível excluir agora. Tente novamente.') }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Apaga definitivamente seu login e todos os seus planejamentos e objetivos dos nossos servidores. Não dá para desfazer — baixe um backup antes.</p>
      {!open ? (
        <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setOpen(true)}><Trash2 />Excluir minha conta…</Button>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="s-del">Digite {CONFIRM_WORD} para confirmar</Label>
          <Input id="s-del" value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} />
          <div className="flex gap-2">
            <Button variant="destructive" disabled={word.trim().toUpperCase() !== CONFIRM_WORD || busy} onClick={() => void confirm()}>{busy ? 'Excluindo…' : 'Excluir definitivamente'}</Button>
            <Button variant="ghost" onClick={() => { setOpen(false); setWord(''); setError('') }}>Cancelar</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
