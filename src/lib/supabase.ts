import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Modo nuvem só liga quando as duas variáveis estão definidas; senão o app usa o login local. */
export const isCloud = Boolean(url && key)

/** A chave "anon" é pública por projeto; quem protege os dados são as regras RLS do banco. */
export const supabase: SupabaseClient | null = isCloud
  ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null
