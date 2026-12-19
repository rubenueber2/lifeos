import { beforeEach, describe, expect, it } from 'vitest'
import { AUTH_KEY, hasPassword, isUnlocked, lock, resetEverything, setPassword, unlock, verifyPassword } from './auth'

describe('auth', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear() })

  it('só aceita a senha correta e não guarda a senha em texto', async () => {
    expect(hasPassword()).toBe(false)
    await setPassword('segredo123')
    expect(hasPassword()).toBe(true)
    expect(localStorage.getItem(AUTH_KEY)).not.toContain('segredo123')
    expect(await verifyPassword('segredo123')).toBe(true)
    expect(await verifyPassword('errada')).toBe(false)
  })

  it('sessão: unlock/lock', () => {
    expect(isUnlocked()).toBe(false)
    unlock(); expect(isUnlocked()).toBe(true)
    lock(); expect(isUnlocked()).toBe(false)
  })

  it('reset apaga senha e dados', async () => {
    await setPassword('segredo123'); localStorage.setItem('lifeos:data:v1', '{}'); unlock()
    resetEverything()
    expect(hasPassword()).toBe(false)
    expect(localStorage.getItem('lifeos:data:v1')).toBeNull()
    expect(isUnlocked()).toBe(false)
  })
})
