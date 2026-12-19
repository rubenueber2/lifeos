# LifeOS

Mini aplicativo web para **planejamento estratégico de vida** e acompanhamento de objetivos pessoais e profissionais.
Interface minimalista, responsiva e com dark mode. Todos os dados ficam no **LocalStorage** do navegador
(sem login, sem backend, sem IA).

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 3 · componentes no estilo shadcn/ui (Radix UI + cva) · Lucide Icons · Recharts · Vitest

## Instalação e execução

Requer Node.js 20+.

```bash
npm install
npm run dev        # desenvolvimento em http://localhost:5173
npm run build      # typecheck + build de produção em dist/
npm run preview    # serve o build de produção
npm test           # testes unitários (Vitest)
```

## Funcionalidades

- **Dashboard** — total, concluídos, pendentes e atrasados; progresso geral; progresso por categoria; próximos objetivos; gráficos (status e objetivos por ano). Os cards de indicadores levam à lista já filtrada.
- **Planejamento** — vários planejamentos por período (ex.: 2027–2031), com seletor no topo; categorias personalizáveis (nome, cor, ícone). Já vêm as 9 categorias sugeridas.
- **Objetivos** — criar, editar e excluir (nome, categoria, descrição, prazo opcional, progresso 0–100%, prioridade, recompensa, anotações). Visualização em **cards** ou **tabela**; filtros por categoria, status, prioridade e busca por texto.
- **Status automático** — 0% = Não iniciado · 1–99% = Em andamento · 100% = Concluído. Objetivos com prazo vencido e não concluídos são marcados como **Atrasado**.
- **Plano de ação** — checklist dentro de cada objetivo. Quando há tarefas, o progresso acompanha as tarefas concluídas (ainda pode ser ajustado manualmente).
- **Timeline** — objetivos agrupados por ano/mês do prazo, com marcador de "Hoje" e grupo de objetivos sem prazo.

### Dados iniciais

Na primeira execução o app carrega os objetivos da planilha de referência (*Planejamento Macro – 2024–2029*), já distribuídos nas categorias. Em **Planejamento → Dados** é possível recarregar o exemplo ou limpar tudo.
Chave do LocalStorage: `lifeos:data:v1` (tema: `lifeos:theme`).

## Estrutura

```
src/
  types/            modelos (Goal, Category, Plan, AppData)
  lib/              regras puras e testadas: status, atraso, filtros, estatísticas, timeline, storage, seed
  store.tsx         estado global (useReducer + persistência em LocalStorage)
  ui.tsx            estado de navegação/filtros/diálogo
  components/ui/    primitivos (Button, Card, Input, Dialog, Checkbox, Progress…)
  components/layout/ AppShell (sidebar, topbar, tema)
  features/         GoalDialog (form + checklist), GoalViews (cards/tabela), badges
  pages/            Dashboard, Planning, Goals, Timeline
```

Para expandir: a lógica de negócio está isolada em `src/lib` e as mutações em `reducer` (`src/store.tsx`);
trocar o LocalStorage por uma API exige alterar apenas `src/lib/storage.ts` e o `StoreProvider`.
