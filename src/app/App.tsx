import { useState } from 'react';
import { WorkshopScreen } from '@/screens/Workshop/WorkshopScreen';
import { DynoScreen } from '@/screens/Dyno/DynoScreen';
import { GarageScreen } from '@/screens/Garage/GarageScreen';
import { FinanceScreen } from '@/screens/Finance/FinanceScreen';
import { RaceScreen } from '@/screens/Race/RaceScreen';
import { CalendarScreen } from '@/screens/Calendar/CalendarScreen';
import { StandingsScreen } from '@/screens/Standings/StandingsScreen';
import { PlaceholderScreen } from '@/screens/Placeholder/PlaceholderScreen';
import { useAppStore } from '@/game/state/store';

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
  const cash = useAppStore((s) => s.save.team.cash);
  const season = useAppStore((s) => s.save.season);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">F1</span>
          <span className="brand-name">CLASS</span>
          <span className="brand-era">ERA DE OURO</span>
        </div>
        <div className="topbar-status">
          <span className="topbar-season">TEMPORADA {season.year} / RODADA {String(season.round).padStart(2, '0')}</span>
          <span className="topbar-cash">SALDO $ {cash.toLocaleString('pt-BR')}</span>
        </div>
      </header>

      <div className="shell">
        <nav className="nav" aria-label="Navegação principal">
          <div className="nav-section">GERENCIAMENTO</div>
          {SCREENS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`nav-item${screen === s.id ? ' active' : ''}`}
              onClick={() => setScreen(s.id)}
            >
              <span className="nav-index">{String(i + 1).padStart(2, '0')}</span>
              <span className="nav-label">{s.label}</span>
            </button>
          ))}
        </nav>

        <main className="main">
          {screen === 'workshop' && <WorkshopScreen />}
          {screen === 'dyno' && <DynoScreen />}
          {screen === 'garage' && <GarageScreen />}
          {screen === 'rnd' && <PlaceholderScreen title="P&D" description="Árvore de desenvolvimento (futuro)." />}
          {screen === 'calendar' && <CalendarScreen />}
          {screen === 'race' && <RaceScreen />}
          {screen === 'standings' && <StandingsScreen />}
          {screen === 'finance' && <FinanceScreen />}
        </main>
      </div>

      <footer className="footer">
        <span>Sem dependências novas. Simulação determinística no núcleo.</span>
        <span className="footer-right">v0 Fase 5</span>
      </footer>
    </div>
  );
}
