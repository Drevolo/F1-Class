import { useState } from 'react';
import { WorkshopScreen } from '@/screens/Workshop/WorkshopScreen';
import { DynoScreen } from '@/screens/Dyno/DynoScreen';
import { GarageScreen } from '@/screens/Garage/GarageScreen';
import { FinanceScreen } from '@/screens/Finance/FinanceScreen';
import { RaceScreen } from '@/screens/Race/RaceScreen';
import { PlaceholderScreen } from '@/screens/Placeholder/PlaceholderScreen';

const SCREENS = [
  { id: 'workshop', label: 'Oficina' },
  { id: 'dyno', label: 'DinamÃ´metro' },
  { id: 'garage', label: 'Garagem' },
  { id: 'rnd', label: 'P&D' },
  { id: 'calendar', label: 'CalendÃ¡rio' },
  { id: 'race', label: 'Corrida' },
  { id: 'standings', label: 'ClassificaÃ§Ã£o' },
  { id: 'finance', label: 'FinanÃ§as' },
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
        <div className="topbar-status">ProtÃ³tipo â€” Fase 2 (nÃºcleo + oficina + dinamÃ´metro)</div>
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
          {screen === 'garage' && <GarageScreen />}
          {screen === 'rnd' && <PlaceholderScreen title="P&D" description="Ãrvore de desenvolvimento (Fase 3)." />}
          {screen === 'calendar' && <PlaceholderScreen title="CalendÃ¡rio" description="Temporada e eventos (Fase 5)." />}
          {screen === 'race' && <RaceScreen />}
          {screen === 'standings' && <PlaceholderScreen title="ClassificaÃ§Ã£o" description="Pontos e campeonato (Fase 5)." />}
          {screen === 'finance' && <FinanceScreen />}
        </main>
      </div>
    </div>
  );
}


