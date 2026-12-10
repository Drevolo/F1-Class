# Especificação Executável — Fase 0 + Fase 1

> Fonte de verdade: `PLANO-DO-JOGO.txt`. Este documento detalha o "Próximo passo": Fase 0 (fundação) e Fase 1 (núcleo físico headless), com arquivos exatos, tipos, fórmulas fechadas e casos de golden test.

## 0. Princípios (não negociáveis)

- Falha **causal e determinística**. Nenhuma quebra sorteada em tempo de execução.
- Aleatoriedade permitida **somente** em: tolerância de fabricação por peça (na compra), clima, agressividade do piloto, ruído de sensor. Sempre via `sim/rng.ts`.
- `Math.random()` é proibido em `src/game/`. Verificação: `grep -R "Math.random" src/game` deve retornar vazio.
- Fórmulas em `src/game/sim/`. Números de balanceamento em `src/game/data/rules.json`.
- Funções puras: `(estado, regras, rng?) -> novoEstado/resultado`. Sem I/O, sem `Date.now()` na simulação.
- Arquivos < 200 linhas. 1 componente por arquivo. TypeScript estrito, sem `any`.

## 1. Fase 0 — Fundação

### 1.1 Scaffold / tooling

Arquivos:
- `package.json` — scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `test` (`vitest run`), `test:watch`, `typecheck` (`tsc --noEmit`).
- `tsconfig.json` — strict, ES2022, JSX react-jsx, bundler resolution, paths `@/*` -> `src/*`.
- `vite.config.ts` — plugin react, alias `@`.
- `vitest.config.ts` — environment node (sim é puro), include `tests/**/*.test.ts` e `src/**/*.test.ts`, alias `@`.
- `index.html` — mount `#root`, PT-BR.
- `src/main.tsx` — bootstrap React.
- `src/app/App.tsx` — shell navegável vazio (abas/placeholder das telas).
- `src/app/tokens.css` — tokens de cor/tipografia/espaçamento (tema era de ouro).
- `src/app/app.css` — layout base.

Dependências permitidas (já no plano): `react`, `react-dom`, `zustand`. Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@types/react`, `@types/react-dom`.

Critério de pronto: `npm run typecheck`, `npm run test`, `npm run build` passam; app abre com shell navegável.

### 1.2 Tipos (`src/game/types/`)

`part.ts`
```ts
export type PartCategory = 'engine' | 'chassis' | 'transmission' | 'tires' | 'aero';
export type PartSlot =
  | 'block' | 'head' | 'pistons' | 'crankshaft'
  | 'intake' | 'turbo' | 'exhaust' | 'ecu'
  | 'chassis' | 'gearbox' | 'clutch' | 'tires' | 'aero' | 'radiator' | 'oilPump';

export interface PartSpec {           // definição estática (data/parts.json)
  id: string;
  name: string;
  slot: PartSlot;
  category: PartCategory;
  basePower: number;      // contribuição CV
  baseTorque: number;     // Nm
  rpmLimit: number;       // rpm seguro
  boostMax: number;       // bar (0 para NA)
  tempMaxC: number;       // limite térmico
  reliability: number;    // 0..1 (1 = muito confiável)
  weightKg: number;
  cost: number;
  baseWear: number;       // desgaste base por volta (ex.: 0.004)
}

export interface PartInstance {       // estado mutável (save)
  specId: string;
  quality: number;        // 0.97..1.03 (sorteado na compra)
  damage: number;         // 0..1 (acumulado)
  hiddenTolerance: number;// 0..0.03 (sorteado na compra)
  totalLaps: number;
}

export interface PartState extends PartInstance {
  failed: boolean;
  failureMode?: FailureMode;
}
```

`failure.ts`
```ts
export type FailureMode =
  | 'piston_melt'        // 1
  | 'ring_break'         // 2
  | 'head_gasket'        // 3
  | 'valve_float'        // 4
  | 'bearing_spin'       // 5
  | 'turbo_overspeed'    // 6
  | 'crank_bearing'      // 7
  | 'gearbox_clutch';    // 8

export interface FailureReport {
  mode: FailureMode;
  partSpecId: string;
  lap: number;
  cause: string;              // texto PT-BR explicando causa dominante
  dominantFactor: 'thermal' | 'mechanical' | 'knock' | 'fatigue';
  factors: { thermal: number; mechanical: number; knock: number; fatigue: number };
  warnings: string[];         // avisos emitidos antes da falha
}
```

`engine.ts`
```ts
import type { PartInstance } from './part';

export interface EngineConfig {
  parts: Record<string, PartInstance>; // key = slot
  afr: number;        // razão ar/combustível (ex.: 12.5 rica .. 14.0 pobre)
  advanceDeg: number; // avanço de ignição
  boostTarget: number;// bar
  redlineRpm: number;
}

export interface EngineState {
  tempC: number;
  oilPressureBar: number;
  vibration: number;     // 0..1
  knockLevel: number;    // 0..1
  egtC: number;
}

export interface DynoPoint { rpm: number; torqueNm: number; powerCv: number; }
export interface DynoCurve { points: DynoPoint[]; peakPowerCv: number; peakTorqueNm: number; }
```

`car.ts`, `season.ts`, `economy.ts` — declarar interfaces mínimas estáveis (ids, campos usados pelo save). Podem ser expandidas em fases futuras, mas não quebradas sem migração.

`index.ts` — reexporta os tipos públicos.

### 1.3 RNG (`src/game/sim/rng.ts`)

```ts
export type Rng = () => number; // retorna [0, 1)

export function createRng(seed: number): Rng { /* mulberry32 */ }
export function randRange(rng: Rng, min: number, max: number): number;
export function randInt(rng: Rng, min: number, max: number): number; // inclusivo
```

Requisitos: determinístico; sem estado global; sem `Math.random()`.

### 1.4 Save versionado (`src/game/state/save.ts`)

```ts
export const SAVE_SCHEMA_VERSION = 1;
export interface SaveGame { schemaVersion: number; seed: number; createdAt: string; /* ... */ }
export function serialize(save: SaveGame): string;
export function deserialize(raw: string): SaveGame; // valida + migra
export function migrate(save: unknown): SaveGame;   // lança erro claro se impossível
```

Regras: `schemaVersion` obrigatório; toda mudança de shape incrementa versão e adiciona migração; round-trip preserva `PartInstance` (damage/quality/tolerance/totalLaps).

### 1.5 Store (`src/game/state/store.ts`)

Zustand store único com slices: `game` (save atual), `ui` (tela ativa). Ações mínimas: `newGame(seed)`, `load(raw)`, `exportSave()`. Sem lógica de simulação dentro do store (store chama sim/).

### 1.6 Dados (`src/game/data/rules.json`)

Centraliza números (valores iniciais; balanceáveis):
```json
{
  "damage": { "wRpm": 0.40, "wBoost": 0.30, "wTemp": 0.25, "wKnock": 1.20, "exponent": 3 },
  "thermal": { "kPower": 0.08, "kKnock": 18, "kLean": 6, "kCool": 0.035, "ambientC": 25 },
  "knock": { "afrLeanThreshold": 13.2, "afrLeanPerUnit": 0.18, "advanceThresholdDeg": 30, "advancePerDeg": 0.04, "tempThresholdC": 920, "tempPer10C": 0.06 },
  "dyno": { "rpmStep": 250 },
  "endurance": { "laps": 100, "lapSeconds": 5 }
}
```
(Os valores são ponto de partida; golden tests fixam o comportamento esperado e qualquer ajuste deve manter os testes coerentes.)

## 2. Fase 1 — Núcleo físico (headless)

Todos os módulos em `src/game/sim/`, puros e testados.

### 2.1 `thermal.ts`
Entrada: estado térmico atual, carga do motor (powerFactor 0..1), knock, mistura (afr), coolingFactor, speedFactor, regras.  
Saída: novo `EngineState` (tempC, egtC atualizados).

Fórmula (por tick/volta):
```
heatGain = kPower*powerFactor + kKnock*knock + kLean*max(0, afr - afrStoichRef)
cooling  = kCool * max(0, tempC - ambientC) * coolingFactor * speedFactor
tempNext = clamp(tempC + heatGain - cooling, ambientC, tempMaxC * 1.2)
egtC     = baseEgt + egtPerPower*powerFactor + egtPerLean*max(0, afr-12.8)*10 + egtPerKnock*knock
```
Constantes (k*, baseEgt etc.) vêm de `rules.json`.

### 2.2 `knock.ts`
Entrada: `EngineState`/temp, afr, advanceDeg, rpm, redline, regras.  
Saída: `knockLevel` 0..1 e flags de aviso.

Fórmula:
```
leanTerm    = max(0, (afr - afrLeanThreshold)) * afrLeanPerUnit
advanceTerm = max(0, (advanceDeg - advanceThresholdDeg)) * advancePerDeg
tempTerm    = max(0, (tempC - tempThresholdC) / 10) * tempPer10C
knockRaw    = leanTerm + advanceTerm + tempTerm
knock       = clamp(knockRaw, 0, 1)
```
Determinístico. Sem random.

### 2.3 `damage.ts`
Entrada: `PartInstance`, carga calculada, `rules.damage`, spec da peça.  
Saída: novo `PartInstance` (damage/totalLaps atualizados) + `failed`.

Fórmulas:
```
rpmRatio   = clamp(rpm / rpmLimit, 0, 1.5)
boostRatio = boostMax > 0 ? clamp(boost / boostMax, 0, 1.5) : 0
tempRatio  = clamp(tempC / tempMaxC, 0, 1.5)
knockTerm  = clamp(knockLevel, 0, 1)

load  = wRpm*rpmRatio + wBoost*boostRatio + wTemp*tempRatio + wKnock*knockTerm
delta = pow(max(0, load), exponent) * spec.baseWear / max(0.5, quality)
damageNext = min(1.5, damage + delta)
failed = damageNext >= (1 - hiddenTolerance)
```

Avisos (não mudam estado): `warning` quando damage >= 0.7, `critical` quando >= 0.9.

### 2.4 `failure.ts`
Responsável por: determinar qual peça falhou primeiro num passo, mapear peça/condição -> `FailureMode`, e montar `FailureReport`.

Mapeamento (MVP):
- pistons + knock alto / temp alta -> `piston_melt`
- pistons + fadiga térmica prolongada -> `ring_break`
- head/gasket + superaquecimento -> `head_gasket`
- valve/train (modelado no head) + rpmRatio > 1.0 -> `valve_float`
- crankshaft/oil + oilPressure baixa + alta carga -> `bearing_spin` / `crank_bearing`
- turbo + boostRatio > 1.0 + temp alta -> `turbo_overspeed`
- gearbox/clutch + torque acima da capacidade -> `gearbox_clutch`

O relatório deve incluir: modo, peça, volta, causa dominante (maior contribuição acumulada nas últimas N voltas), valores medidos e recomendações em PT-BR.

### 2.5 `dyno.ts`
Entrada: `EngineConfig`, specs das peças, regras.  
Saída: `DynoCurve` e função de teste de resistência.

Curva (MVP, determinística): para cada rpm de `idle` até `redline` passo `rpmStep`:
- torque base = soma das contribuições das peças (torque) * modificadores de afr/advance/boost * penalidade por rpm fora da faixa.
- powerCv = torqueNm * rpm / 7023.
- clamp >= 0.

`runEnduranceTest(config, specs, rules, seed)`:
- cria rng com seed;
- instancia estado inicial (temp ambiente, dano atual das peças);
- simula N voltas (rules.endurance.laps), a cada volta: calcula knock -> atualiza térmico -> aplica dano em cada peça -> registra telemetria;
- para na primeira falha ou ao final;
- retorna: `{ completedLaps, failed, failureReport?, snapshots[], finalParts }`.

Os snapshots devem conter por volta: lap, rpm, tempC, egtC, knock, oilPressure, dano por peça (resumo). Usados pela UI e pelos golden tests.

### 2.6 Harness de teste

Arquivos:
- `tests/sim/rng.test.ts`
- `tests/sim/damage.test.ts`
- `tests/sim/thermal.test.ts`
- `tests/sim/knock.test.ts`
- `tests/sim/dyno.test.ts`
- `tests/golden/endurance.golden.test.ts`

## 3. Golden tests (casos obrigatórios)

### G1 — Determinismo
Mesma `seed`, mesma `EngineConfig`, mesmos `PartSpec`s/rules => `runEnduranceTest` retorna resultado idêntico (completedLaps, lap de falha, modo, dano final por peça). Rodar duas vezes e comparar com `toEqual`.

### G2 — Config segura sobrevive 300 voltas
Config "safe":
- afr 12.5, advance 28, boostTarget 0.8, redline 7000
- peças com quality 1.0, hiddenTolerance 0.01, damage 0
- rpmLimit >= 7800, tempMaxC >= 1050, boostMax >= 1.2
- clima/ambiente padrão rules.thermal.ambientC
Expectativa: nenhuma falha em 300 voltas; dano de pistão < 0.60 ao final.

### G3 — Config agressiva quebra por detonação (~48 voltas, ±10)
Config "aggressive":
- afr 13.9, advance 36, boostTarget 1.15, redline 7400
- peças com quality 0.99, hiddenTolerance 0.005, damage 0
- mesmos limites de peça
Expectativa: falha entre voltas 35 e 70; modo `piston_melt` ou `ring_break`; relatório aponta knock/thermal como dominante; warnings emitidos antes da falha.

> Nota: a faixa ±10 é a meta inicial de implementação; ao calibrar rules.json, apertar para ±2 conforme plano.

### G4 — Sem Math.random
Teste estático: ler arquivos em `src/game/sim/` e afirmar que nenhum contém `Math.random`.

### G5 — Round-trip de save
Criar save com PartInstance danificado (damage 0.42, quality 0.98, tolerance 0.01, totalLaps 120), serializar, desserializar, comparar.

## 4. Contratos de integração (para UI)

A UI (DeepSeek) só pode consumir:
- tipos de `src/game/types/`
- `createRng` (para seed de preview, nunca para decidir falha na UI)
- `getDynoCurve(config, specs, rules): DynoCurve`
- `runEnduranceTest(config, specs, rules, seed): EnduranceResult`
- selectors/helpers puros exportados por `sim/`

A UI **não** importa arquivos internos de `sim/` além do índice público (a definir: `src/game/sim/index.ts`).

## 5. Definition of Done (Fase 0+1)

- [ ] `npm run typecheck` passa
- [ ] `npm run test` passa (inclui G1..G5)
- [ ] `npm run build` passa
- [ ] `grep -R "Math.random" src/game` vazio
- [ ] Nenhum arquivo > 200 linhas
- [ ] `rules.json` contém todos os números usados por sim/
- [ ] App sobe com shell navegável
- [ ] `runEnduranceTest` gera `FailureReport` com causa em PT-BR
