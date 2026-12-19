import { useState } from 'react'
import { Lock, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { hasPassword, MIN_PASSWORD, resetEverything, setPassword, verifyPassword } from '@/lib/auth'

export function Login({ onSuccess }: { onSuccess: () => void }) {
  const [setup, setSetup] = useState(() => !hasPassword())
  const [pwd, setPwd] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [askReset, setAskReset] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    if (setup) {
      if (pwd.length < MIN_PASSWORD) return setError(`A senha precisa ter ao menos ${MIN_PASSWORD} caracteres.`)
      if (pwd !== confirm) return setError('As senhas não coincidem.')
    } else if (!pwd) return setError('Informe a senha.')

    setBusy(true)
    try {
      if (setup) {
        await setPassword(pwd)
        onSuccess()
      } else if (await verifyPassword(pwd)) {
        onSuccess()
      } else {
        await new Promise((r) => setTimeout(r, 1000)) // freia tentativas em sequência
        setError('Senha incorreta.')
        setPwd('')
      }
    } catch {
      setError('Não foi possível validar a senha neste navegador (requer HTTPS).')
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    resetEverything()
    setSetup(true); setAskReset(false); setPwd(''); setConfirm(''); setError('')
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></div>
          <h1 className="text-xl font-bold tracking-tight">LifeOS</h1>
          <p className="text-sm text-muted-foreground">
            {setup ? 'Crie uma senha para proteger o acesso ao app neste aparelho.' : 'Digite sua senha para entrar.'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="l-pwd">{setup ? 'Nova senha' : 'Senha'}</Label>
            <Input
              id="l-pwd" type="password" autoFocus value={pwd} autoComplete={setup ? 'new-password' : 'current-password'}
              onChange={(e) => { setPwd(e.target.value); setError('') }}
            />
          </div>
          {setup && (
            <div>
              <Label htmlFor="l-confirm">Confirmar senha</Label>
              <Input id="l-confirm" type="password" value={confirm} autoComplete="new-password" onChange={(e) => { setConfirm(e.target.value); setError('') }} />
            </div>
          )}
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}><Lock />{busy ? 'Aguarde…' : setup ? 'Criar senha e entrar' : 'Entrar'}</Button>
        </form>

        {setup ? (
          <p className="mt-4 text-[11px] text-muted-foreground">
            A senha fica salva só neste navegador (como hash). Ela bloqueia o acesso ao app, mas não criptografa os dados.
          </p>
        ) : askReset ? (
          <div className="mt-4 space-y-2 rounded-md border border-destructive/40 p-3 text-xs">
            <p>Isso apaga a senha <b>e todos os objetivos</b> deste navegador. Se tiver um backup exportado, poderá importá-lo depois.</p>
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" onClick={reset}>Apagar tudo e recomeçar</Button>
              <Button size="sm" variant="ghost" onClick={() => setAskReset(false)}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAskReset(true)} className="mt-4 w-full text-center text-xs text-muted-foreground underline-offset-2 hover:underline">
            Esqueci a senha
          </button>
        )}
      </Card>
    </main>
  )
}
