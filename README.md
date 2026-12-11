# F1 Class

Jogo de gerenciamento F1 1985 (2D, browser) — Vite + TypeScript + React + Zustand.

## Requisitos
- Node.js 20+ (recomendado 22)
- npm

## Rodar em outra máquina
```bash
npm ci
npm run dev
```

## Build / testes
```bash
npx tsc --noEmit
npx vitest run
npm run build
```

## Estrutura importante
- `src/game/sim/` — simulação determinística (puro, sem I/O/Date.now/Math.random)
- `src/game/data/` — dados/balanceamento (`rules.json`, `parts.json`, `engineKits.ts`, `tracks.json`)
- `src/game/sim/rng.ts` — RNG com seed (única fonte de aleatoriedade)
- `src/screens/` — UI (consome sim, não recalcula física)
- `docs/FASE-0-1-SPEC.md` — spec Fase 0/1
- `Visual.pen` — referência visual das telas (abrir com Pencil)
- `Print/` — prints de referência

## Deploy (GitHub Pages)
- Workflow: `.github/workflows/deploy-pages.yml`
- Vite `base`: `/F1-Class/` quando `GITHUB_PAGES` está setado (`vite.config.ts`)
- No GitHub: **Settings → Pages → Source: GitHub Actions**
- URL: https://drevolo.github.io/F1-Class/

## Regras do projeto
- Sem `Math.random()` em `src/game/` (usar `src/game/sim/rng.ts`)
- Sem novas dependências sem aprovação
- Simulação determinística e causal; UI não recalcula física
