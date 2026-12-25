import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { isUnlocked, lock, unlock } from '@/lib/auth'
import { pullRows } from '@/lib/cloud'
import { decideInitial, fromRows, snapshot, toRows } from '@/lib/remote'
import { emptyData } from '@/lib/seed'
import { clearKnown, clearLocal, readKnown, readLocal, writeKnown } from '@/lib/storage'
import { isCloud, supabase } from '@/lib/supabase'
import { syncControl } from '@/lib/syncStatus'
import { CloudLogin, NewPassword } from '@/pages/CloudLogin'
import { Login } from '@/pages/Login'
import type { AppData } from '@/types'

interface Auth {
  logout: () => void
  /** Apaga a conta e todos os dados (LGPD). Retorna uma mensagem de erro, ou null se deu certo. Só no modo nuvem. */
  deleteAccount: (() => Promise<string | null>) | null
  /** Presente só no modo nuvem. */
  user: { id: string; email: string } | null
}
const Ctx = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth fora de <AuthGate>')
  return v
}

type Render = (initial: AppData | undefined) => ReactNode

/** Modo local: bloqueio por senha no aparelho. Modo nuvem: conta Supabase com sincronização. */
export function AuthGate({ children }: { children: Render }) {
  return isCloud ? <CloudGate>{children}</CloudGate> : <LocalGate>{children}</LocalGate>
}

function LocalGate({ children }: { children: Render }) {
  const [open, setOpen] = useState(isUnlocked)
  const logout = useCallback(() => { lock(); setOpen(false) }, [])
  const value = useMemo<Auth>(() => ({ logout, deleteAccount: null, user: null }), [logout])
  if (!open) return <Login onSuccess={() => { unlock(); setOpen(true) }} />
  return <Ctx.Provider value={value}>{children(undefined)}</Ctx.Provider>
}

const Splash = ({ text }: { text: string }) => (
  <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground" role="status">{text}</main>
)

function CloudGate({ children }: { children: Render }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <Splash text="Carregando…" />
  if (!session) return <CloudLogin />
  if (recovery) return <NewPassword onDone={() => setRecovery(false)} />
  return <CloudBoot key={session.user.id} userId={session.user.id} email={session.user.email ?? ''}>{children}</CloudBoot>
}

type Boot =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'conflict'; local: AppData; remote: AppData }
  | { kind: 'ready'; initial: AppData }

/** Busca os dados da conta e decide com o que o app abre (conta, dados deste aparelho ou vazio). */
function CloudBoot({ userId, email, children }: { userId: string; email: string; children: Render }) {
  const [boot, setBoot] = useState<Boot>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  const logout = useCallback(async () => {
    const ok = (await syncControl.flush?.()) ?? true
    if (!ok && !window.confirm('Há alterações ainda não sincronizadas. Se sair agora, elas serão perdidas. Sair mesmo assim?')) return
    clearLocal(); clearKnown(userId)
    await supabase?.auth.signOut()
  }, [userId])

  const deleteAccount = useCallback(async (): Promise<string | null> => {
    if (!supabase) return 'Indisponível.'
    const { error } = await supabase.rpc('delete_my_account')
    if (error) {
      return /could not find|does not exist|schema cache/i.test(error.message)
        ? 'A exclusão de conta ainda não foi habilitada no servidor. Fale com o suporte.'
        : /failed to fetch|network/i.test(error.message) ? 'Sem conexão com o servidor. Tente novamente.' : error.message
    }
    clearLocal(); clearKnown(userId)
    await supabase.auth.signOut()
    return null
  }, [userId])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setBoot({ kind: 'loading' })
      const local = readLocal()
      const known = readKnown(userId)
      try {
        const remote = fromRows(await pullRows(userId))
        if (cancelled) return
        const choice = decideInitial({ local, known, remote })
        if (choice === 'conflict') return setBoot({ kind: 'conflict', local: local!, remote: remote! })
        if (choice === 'remote') writeKnown(userId, snapshot(toRows(remote!)))
        setBoot({ kind: 'ready', initial: choice === 'remote' ? remote! : choice === 'local' ? local! : emptyData() })
      } catch {
        if (cancelled) return
        // offline: abre com a cópia local se este aparelho já sincronizou antes
        if (local && known) return setBoot({ kind: 'ready', initial: local })
        setBoot({ kind: 'error', message: 'Não foi possível carregar seus dados. Verifique a conexão.' })
      }
    })()
    return () => { cancelled = true }
  }, [userId, attempt])

  const value = useMemo<Auth>(() => ({ logout: () => { void logout() }, deleteAccount, user: { id: userId, email } }), [logout, deleteAccount, userId, email])

  if (boot.kind === 'loading') return <Splash text="Carregando seus dados…" />
  if (boot.kind === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-sm space-y-3 p-6 text-center">
          <p className="text-sm">{boot.message}</p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => setAttempt((n) => n + 1)}>Tentar novamente</Button>
            <Button variant="outline" onClick={() => { void logout() }}>Sair</Button>
          </div>
        </Card>
      </main>
    )
  }
  if (boot.kind === 'conflict') {
    const { local, remote } = boot
    const useRemote = () => { writeKnown(userId, snapshot(toRows(remote))); setBoot({ kind: 'ready', initial: remote }) }
    /** Marca o estado da conta como conhecido: o próximo envio troca o conteúdo da conta pelo deste aparelho. */
    const useLocal = () => { writeKnown(userId, snapshot(toRows(remote))); setBoot({ kind: 'ready', initial: local }) }
    const download = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(local, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a'); a.href = url; a.download = 'lifeos-backup-este-aparelho.json'; a.click(); URL.revokeObjectURL(url)
    }
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-md space-y-4 p-6">
          <h1 className="text-lg font-bold">Dados em dois lugares</h1>
          <p className="text-sm text-muted-foreground">
            Este aparelho tem {local.goals.length} objetivos salvos e sua conta já tem {remote.goals.length}. Escolha qual manter — o outro será descartado.
          </p>
          <div className="space-y-2">
            <Button className="w-full" onClick={useRemote}>Usar os dados da conta ({remote.goals.length})</Button>
            <Button className="w-full" variant="secondary" onClick={useLocal}>Enviar os deste aparelho ({local.goals.length}) e substituir a conta</Button>
            <Button className="w-full" variant="ghost" size="sm" onClick={download}>Baixar backup deste aparelho antes de escolher</Button>
          </div>
        </Card>
      </main>
    )
  }
  return <Ctx.Provider value={value}>{children(boot.initial)}</Ctx.Provider>
}
