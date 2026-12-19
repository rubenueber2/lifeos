import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { isUnlocked, lock, unlock } from '@/lib/auth'
import { Login } from '@/pages/Login'

interface Auth { logout: () => void }
const Ctx = createContext<Auth | null>(null)

/** Só renderiza o app (e só então carrega os dados) depois do login. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(isUnlocked)
  const logout = useCallback(() => { lock(); setOpen(false) }, [])
  const value = useMemo(() => ({ logout }), [logout])

  if (!open) return <Login onSuccess={() => { unlock(); setOpen(true) }} />
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): Auth {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth fora de <AuthGate>')
  return v
}
