import { useCallback, useEffect, useRef } from 'react'
import { pullRows, pushOps } from '@/lib/cloud'
import { diff, fromRows, hasOps, emptySnapshot, sameSnapshot, snapshot, toRows } from '@/lib/remote'
import { readKnown, writeKnown } from '@/lib/storage'
import { setSyncStatus, syncControl } from '@/lib/syncStatus'
import { useStore } from '@/store'

const PUSH_DELAY = 800
const PULL_EVERY = 45_000

/** Mantém os dados locais e o Supabase iguais: envia o que mudou e traz o que mudou em outros aparelhos. */
export function CloudSync({ userId }: { userId: string }) {
  const { data, dispatch } = useStore()
  const dataRef = useRef(data)
  dataRef.current = data
  const running = useRef<Promise<boolean> | null>(null)

  const run = useCallback(async (pull: boolean): Promise<boolean> => {
    while (running.current) await running.current.catch(() => false)
    const job = (async () => {
      setSyncStatus('syncing')
      try {
        // 1) envia pendências (repete se o usuário editar durante o envio)
        for (let i = 0; i < 3; i++) {
          const rows = toRows(dataRef.current)
          const ops = diff(rows, readKnown(userId) ?? emptySnapshot())
          if (!hasOps(ops)) break
          await pushOps(userId, ops)
          writeKnown(userId, snapshot(rows))
        }
        // 2) traz mudanças de outros aparelhos, a menos que haja edição local pendente
        if (pull) {
          const remote = fromRows(await pullRows(userId), dataRef.current.activePlanId)
          const localRows = toRows(dataRef.current)
          const known = readKnown(userId) ?? emptySnapshot()
          if (remote && !hasOps(diff(localRows, known))) {
            const remoteSnap = snapshot(toRows(remote))
            if (!sameSnapshot(remoteSnap, snapshot(localRows))) dispatch({ type: 'data/replace', data: remote })
            writeKnown(userId, remoteSnap)
          }
        }
        setSyncStatus('synced')
        return true
      } catch {
        setSyncStatus(navigator.onLine ? 'error' : 'offline')
        return false
      }
    })()
    running.current = job
    try { return await job } finally { running.current = null }
  }, [userId, dispatch])

  // envio com debounce a cada alteração
  useEffect(() => {
    const t = setTimeout(() => { void run(false) }, PUSH_DELAY)
    return () => clearTimeout(t)
  }, [data, run])

  // sincronização completa ao abrir, ao voltar para a aba, ao reconectar e periodicamente
  useEffect(() => {
    void run(true)
    const onVisible = () => { if (document.visibilityState === 'visible') void run(true) }
    const onOnline = () => { void run(true) }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    const onOffline = () => setSyncStatus('offline')
    window.addEventListener('offline', onOffline)
    const iv = setInterval(onVisible, PULL_EVERY)
    syncControl.flush = () => run(false)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      clearInterval(iv)
      syncControl.flush = null
    }
  }, [run])

  return null
}
