import { Component, type ErrorInfo, type ReactNode } from 'react'
import { STORAGE_KEY } from '@/lib/storage'

interface State { failed: boolean }

/** Evita a tela branca: mostra uma saída segura e permite baixar os dados locais antes de recarregar. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }
  static getDerivedStateFromError(): State { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('LifeOS:', error, info.componentStack) }

  private backup = () => {
    let raw: string | null = null
    try { raw = localStorage.getItem(STORAGE_KEY) } catch { /* ignore */ }
    const url = URL.createObjectURL(new Blob([raw ?? '{}'], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'lifeos-backup-emergencia.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const btn = 'rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent'
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-4 rounded-lg border border-border bg-card p-6 text-center">
          <h1 className="text-lg font-bold">Algo deu errado</h1>
          <p className="text-sm text-muted-foreground">Seus dados continuam salvos. Recarregue a página; se o problema voltar, baixe um backup e fale com o suporte.</p>
          <div className="flex justify-center gap-2">
            <button className={`${btn} bg-primary text-primary-foreground hover:bg-primary/90`} onClick={() => location.reload()}>Recarregar</button>
            <button className={btn} onClick={this.backup}>Baixar backup</button>
          </div>
        </div>
      </main>
    )
  }
}
