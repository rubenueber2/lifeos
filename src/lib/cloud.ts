import { supabase } from './supabase'
import { TABLES, type Ops, type Rows, type Table } from './remote'

const client = () => {
  if (!supabase) throw new Error('Supabase não configurado')
  return supabase
}

const check = (error: { message: string } | null) => {
  if (error) throw new Error(error.message)
}

/** Ordem importa: cria planos/categorias antes dos objetivos; apaga objetivos antes de planos/categorias. */
export const pushOps = async (userId: string, ops: Ops): Promise<void> => {
  const db = client()
  for (const t of TABLES) {
    if (ops.upserts[t].length === 0) continue
    const { error } = await db.from(t).upsert(ops.upserts[t].map((r) => ({ ...r, user_id: userId })), { onConflict: 'user_id,id' })
    check(error)
  }
  for (const t of [...TABLES].reverse() as Table[]) {
    if (ops.deletes[t].length === 0) continue
    const { error } = await db.from(t).delete().eq('user_id', userId).in('id', ops.deletes[t])
    check(error)
  }
}

export const pullRows = async (userId: string): Promise<Rows> => {
  const db = client()
  const [plans, categories, goals] = await Promise.all(
    TABLES.map(async (t) => {
      const { data, error } = await db.from(t).select('*').eq('user_id', userId).limit(5000)
      check(error)
      return (data ?? []) as Rows[Table]
    }),
  )
  return { plans, categories, goals }
}
