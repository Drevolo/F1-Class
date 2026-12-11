import { useState } from 'react';
import { WorkshopScreen } from '@/screens/Workshop/WorkshopScreen';
import { DynoScreen } from '@/screens/Dyno/DynoScreen';
import { PlaceholderScreen } from '@/screens/Placeholder/PlaceholderScreen';

const SCREENS = [
  { id: 'workshop', label: 'Oficina' },
  { id: 'dyno', label: 'Dinamômetro' },
  { id: 'garage', label: 'Garagem' },
  { id: 'rnd', label: 'P&D' },
  { id: 'calendar', label: 'Calendário' },
  { id: 'race', label: 'Corrida' },
  { id: 'standings', label: 'Classificação' },
  { id: 'finance', label: 'Finanças' },
] as const;

type ScreenId = (typeof SCREENS)[number]['id'];

export function App() {
  const [screen, setScreen] = useState<ScreenId>('workshop');

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">F1</span>
          <span className="brand-name">CLASS</span>
          <span className="brand-era">ERA DE OURO</span>
        </div>
        <div className="topbar-status">Protótipo — Fase 2 (núcleo + oficina + dinamômetro)</div>
      </header>
      <div className="shell">
        <nav className="nav" aria-label="Telas">
          {SCREENS.map((s) => (
            <button
              key={s.id}
              className={s.id === screen ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setScreen(s.id)}
              type="button"
            >
              {s.label}
            </button>
          ))}
        </nav>
        <main className="main">
          <h1 className="screen-title">{SCREENS.find((s) => s.id === screen)?.label}</h1>
          {screen === 'workshop' && <WorkshopScreen />}
          {screen === 'dyno' && <DynoScreen />}
          {screen === 'garage' && <PlaceholderScreen title="Garagem" description="Gestão de carro e peças (Fase 3)." />}
          {screen === 'rnd' && <PlaceholderScreen title="P&D" description="Árvore de desenvolvimento (Fase 3)." />}
          {screen === 'calendar' && <PlaceholderScreen title="Calendário" description="Temporada e eventos (Fase 5)." />}
          {screen === 'race' && <PlaceholderScreen title="Corrida" description="Simulação de corrida e telemetria (Fase 4)." />}
          {screen === 'standings' && <PlaceholderScreen title="Classificação" description="Pontos e campeonato (Fase 5)." />}
          {screen === 'finance' && <PlaceholderScreen title="Finanças" description="Patrocínio, custos e saldo (Fase 3)." />}
        </main>
      </div>
    </div>
  );
}
