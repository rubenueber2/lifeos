import { useSyncExternalStore } from 'react'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'

let status: SyncStatus = 'idle'
const subs = new Set<() => void>()

export const setSyncStatus = (s: SyncStatus): void => {
  if (s === status) return
  status = s
  subs.forEach((f) => f())
}
export const useSyncStatus = (): SyncStatus =>
  useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => status)

/** Registrado pelo componente de sincronização; usado pelo logout para enviar pendências. */
export const syncControl: { flush: (() => Promise<boolean>) | null } = { flush: null }
