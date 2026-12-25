import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { LegalDialog, type LegalKind } from '@/features/Legal'
import { supabase } from '@/lib/supabase'

const redirectTo = () => `${window.location.origin}${window.location.pathname}`
const MIN_PASSWORD = 8
/** O botão do Google só aparece quando o provedor foi configurado no Supabase (VITE_ENABLE_GOOGLE=true). */
const GOOGLE_ENABLED = import.meta.env.VITE_ENABLE_GOOGLE === 'true'

/** Traduz as mensagens mais comuns do Supabase Auth. */
const friendly = (message: string): string => {
  if (/failed to fetch|networkerror|network request failed/i.test(message)) return 'Sem conexão com o servidor. Tente novamente.'
  if (/invalid login credentials/i.test(message)) return 'E-mail ou senha incorretos.'
  if (/already registered/i.test(message)) return 'Este e-mail já tem conta. Use "Entrar".'
  if (/email not confirmed/i.test(message)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (/rate limit/i.test(message)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  return message
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z" />
  </svg>
)

type Mode = 'signin' | 'signup' | 'forgot'

export function CloudLogin() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [legal, setLegal] = useState<LegalKind | null>(null)

  const go = (m: Mode) => { setMode(m); setError(''); setInfo('') }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || !supabase) return
    setError(''); setInfo('')
    if (!email.trim()) return setError('Informe o e-mail.')
    if (mode !== 'forgot' && !pwd) return setError('Informe a senha.')
    if (mode === 'signup' && pwd.length < MIN_PASSWORD) return setError(`A senha precisa ter ao menos ${MIN_PASSWORD} caracteres.`)
    if (mode === 'signup' && !accepted) return setError('Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.')

    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd })
        if (error) setError(friendly(error.message))
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pwd, options: { emailRedirectTo: redirectTo() } })
        if (error) setError(friendly(error.message))
        else if (!data.session) setInfo('Conta criada! Confirme seu e-mail pelo link que enviamos e depois entre.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectTo() })
        if (error) setError(friendly(error.message))
        else setInfo('Se o e-mail existir, enviamos um link para redefinir a senha.')
      }
    } catch {
      setError('Sem conexão com o servidor. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    if (!supabase) return
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } })
    if (error) setError(friendly(error.message))
  }

  const title = mode === 'signin' ? 'Entrar' : mode === 'signup' ? 'Criar conta' : 'Redefinir senha'

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></div>
          <h1 className="text-xl font-bold tracking-tight">LifeOS</h1>
          <p className="text-sm text-muted-foreground">{title} para acessar seus objetivos em qualquer aparelho.</p>
        </div>

        {mode !== 'forgot' && GOOGLE_ENABLED && (
          <>
            <Button variant="outline" className="w-full" onClick={google}><GoogleIcon />Continuar com Google</Button>
            <div className="my-4 flex items-center gap-3 text-[11px] text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
          </>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="l-email">E-mail</Label>
            <Input id="l-email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
          </div>
          {mode !== 'forgot' && (
            <div>
              <Label htmlFor="l-pwd">Senha</Label>
              <Input id="l-pwd" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pwd} onChange={(e) => { setPwd(e.target.value); setError('') }} />
            </div>
          )}
          {mode === 'signup' && (
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" className="mt-0.5 size-4 accent-[hsl(var(--primary))]" checked={accepted} onChange={(e) => { setAccepted(e.target.checked); setError('') }} />
              <span>
                Li e aceito os <button type="button" className="text-primary underline" onClick={() => setLegal('terms')}>Termos de Uso</button> e
                a <button type="button" className="text-primary underline" onClick={() => setLegal('privacy')}>Política de Privacidade</button>.
              </span>
            </label>
          )}
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          {info && <p role="status" className="text-xs text-success">{info}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Aguarde…' : mode === 'signin' ? 'Entrar' : mode === 'signup' ? 'Criar conta' : 'Enviar link'}
          </Button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
          {mode === 'signin' && <>
            <button type="button" className="hover:underline" onClick={() => go('forgot')}>Esqueci a senha</button>
            <button type="button" className="hover:underline" onClick={() => go('signup')}>Não tem conta? Criar conta</button>
          </>}
          {mode !== 'signin' && <button type="button" className="hover:underline" onClick={() => go('signin')}>Voltar para entrar</button>}
        </div>
        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          <button type="button" className="hover:underline" onClick={() => setLegal('terms')}>Termos de Uso</button> ·{' '}
          <button type="button" className="hover:underline" onClick={() => setLegal('privacy')}>Privacidade</button>
        </p>
      </Card>
      <LegalDialog kind={legal} onClose={() => setLegal(null)} />
    </main>
  )
}

export function NewPassword({ onDone }: { onDone: () => void }) {
  const [pwd, setPwd] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || busy) return
    if (pwd.length < MIN_PASSWORD) return setError(`A senha precisa ter ao menos ${MIN_PASSWORD} caracteres.`)
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pwd })
    setBusy(false)
    if (error) setError(friendly(error.message))
    else onDone()
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <h1 className="mb-1 text-xl font-bold tracking-tight">Nova senha</h1>
        <p className="mb-4 text-sm text-muted-foreground">Escolha a nova senha da sua conta.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="n-pwd">Nova senha</Label>
            <Input id="n-pwd" type="password" autoComplete="new-password" autoFocus value={pwd} onChange={(e) => { setPwd(e.target.value); setError('') }} />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar senha'}</Button>
        </form>
      </Card>
    </main>
  )
}
