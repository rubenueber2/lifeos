/**
 * Bloqueio local por senha. Não há servidor: a senha é guardada só como hash (PBKDF2)
 * no navegador e protege a *interface*, não criptografa os dados armazenados.
 */
export const AUTH_KEY = 'lifeos:auth'
export const SESSION_KEY = 'lifeos:session'
export const MIN_PASSWORD = 6
const ITERATIONS = 200_000

interface Credential { salt: string; hash: string; iterations: number }

const toB64 = (b: ArrayBuffer | Uint8Array): string => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b)))
const fromB64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

const derive = async (password: string, salt: Uint8Array, iterations: number): Promise<string> => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256)
  return toB64(bits)
}

const read = (): Credential | null => {
  try {
    const c = JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null')
    return c && typeof c.salt === 'string' && typeof c.hash === 'string' && Number.isInteger(c.iterations) ? c : null
  } catch { return null }
}

export const hasPassword = (): boolean => read() !== null

export const setPassword = async (password: string): Promise<void> => {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const cred: Credential = { salt: toB64(salt), hash: await derive(password, salt, ITERATIONS), iterations: ITERATIONS }
  localStorage.setItem(AUTH_KEY, JSON.stringify(cred))
}

/** Compara em tempo constante. */
export const verifyPassword = async (password: string): Promise<boolean> => {
  const c = read()
  if (!c) return false
  const hash = await derive(password, fromB64(c.salt), c.iterations)
  if (hash.length !== c.hash.length) return false
  let diff = 0
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ c.hash.charCodeAt(i)
  return diff === 0
}

export const isUnlocked = (): boolean => {
  try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
}
export const unlock = (): void => { try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* ignore */ } }
export const lock = (): void => { try { sessionStorage.removeItem(SESSION_KEY) } catch { /* ignore */ } }

/** "Esqueci a senha": remove a senha e todos os dados deste navegador. */
export const resetEverything = (): void => {
  lock()
  try {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem('lifeos:data:v1')
    localStorage.removeItem('lifeos:view')
  } catch { /* ignore */ }
}
