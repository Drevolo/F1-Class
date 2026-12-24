import wordmark from '@/art/wordmark.svg?inline';
import {money} from './presentation';
import {PixelIcon} from './PixelIcon';
import {Controls} from '@/audio/Controls';
import {Team} from './Team';
import {Partida} from './Partida';
import { DashboardScreen } from '@/screens/Dashboard/DashboardScreen';
import { WorkshopScreen } from '@/screens/Workshop/WorkshopScreen';
import { DynoScreen } from '@/screens/Dyno/DynoScreen';
import { GarageScreen } from '@/screens/Garage/GarageScreen';
import { RndScreen } from '@/screens/Rnd/RndScreen';
import { RaceScreen } from '@/screens/Race/RaceScreen';
import { CalendarScreen } from '@/screens/Calendar/CalendarScreen';
import { StandingsScreen } from '@/screens/Standings/StandingsScreen';
import { FinanceScreen } from '@/screens/Finance/FinanceScreen';
import { useAppStore, type ScreenId } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';

const NAV: Array<{ id: ScreenId; label: string }> = [
  { id: 'dashboard', label: 'Painel' },
  { id: 'workshop', label: 'Oficina' },
  { id: 'dyno', label: 'Dinamômetro' },
  { id: 'garage', label: 'Garagem' },
  { id: 'rnd', label: 'P&D' },
  { id: 'calendar', label: 'Calendário' },
  { id: 'race', label: 'Corrida' },
  { id: 'standings', label: 'Campeonato' },
  { id: 'finance', label: 'Finanças' },
];

export function App() {
  const locked = useAppStore(s=>!!s.save.session);
  const car=useAppStore(s=>s.car);
  const revision = useAppStore(s=>s.revision);
  const screen = useAppStore((s) => s.screen);
  const setScreen = useAppStore((s) => s.setScreen);
  const cash = useAppStore((s) => s.save.team.cash);
  const season = useAppStore((s) => s.save.season);

  const current = season.calendar.find((c) => c.round === season.round);
  const track = current ? getTrackById(current.trackId) : undefined;
  const gp = track ? `GP DE ${track.name}` : 'TEMPORADA ENCERRADA';

  return (
    <div className="app" data-screen={screen}>
      <header className="topbar">
        <div className="brand">
          <img className="game-logo" src={wordmark} alt="F1 Class"/>
        </div>
        <div className="topbar-status">
          <button disabled={locked} className="topbar-season" type="button" onClick={() => setScreen('calendar')} title="Abrir calendário">
            Temporada {season.year} / {gp}
          </button>
          <Controls/><Partida/>
          <button type="button" disabled={locked} onClick={()=>setScreen('finance')} className="topbar-cash" data-debt={cash<0} title="Abrir finanças"><PixelIcon name="finance"/>{money(cash)}</button>
        </div>
      </header>

      <div className="shell">
        <nav className="nav" aria-label="Navegação principal">
          <div className="nav-section">Diretoria</div>
          {NAV.map((item) => (
            <button
              key={item.id}
              disabled={locked && item.id!=='race'}
              title={locked?'Registre o resultado antes de sair da corrida.':item.label}
              type="button"
              className={`nav-item${screen === item.id ? ' active' : ''}`}
              aria-current={screen === item.id ? 'page' : undefined}
              onClick={() => setScreen(item.id)}
            >
              <PixelIcon name={item.id}/>{item.label}
            </button>
          ))}
        </nav>

        <Team/><main className="main" key={revision+car}>
          {screen === 'dashboard' && <DashboardScreen />}
          {screen === 'workshop' && <WorkshopScreen />}
          {screen === 'dyno' && <DynoScreen />}
          {screen === 'garage' && <GarageScreen />}
          {screen === 'rnd' && <RndScreen />}
          {screen === 'race' && <RaceScreen />}
          {screen === 'calendar' && <CalendarScreen />}
          {screen === 'standings' && <StandingsScreen />}
          {screen === 'finance' && <FinanceScreen />}
        </main>
      </div>
    </div>
  );
}
