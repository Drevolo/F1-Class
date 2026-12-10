import { useState } from 'react';

const SCREENS = [
  'Oficina',
  'Dinamômetro',
  'Garagem',
  'P&D',
  'Calendário',
  'Corrida',
  'Classificação',
  'Finanças',
] as const;

type Screen = (typeof SCREENS)[number];

export function App() {
  const [screen, setScreen] = useState<Screen>('Oficina');

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">F1</span>
          <span className="brand-name">CLASS</span>
          <span className="brand-era">ERA DE OURO</span>
        </div>
        <div className="topbar-status">Protótipo — Fase 0</div>
      </header>
      <div className="shell">
        <nav className="nav" aria-label="Telas">
          {SCREENS.map((name) => (
            <button
              key={name}
              className={name === screen ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setScreen(name)}
              type="button"
            >
              {name}
            </button>
          ))}
        </nav>
        <main className="main">
          <h1 className="screen-title">{screen}</h1>
          <p className="placeholder">
            Fundação pronta. A simulação física (Fase 1) e esta tela serão implementadas nas próximas fases.
          </p>
          <div className="placeholder-grid">
            <div className="panel">
              <div className="panel-title">Motor</div>
              <div className="panel-body">Nenhum motor montado.</div>
            </div>
            <div className="panel">
              <div className="panel-title">Estado</div>
              <div className="panel-body">Aguardando núcleo de simulação.</div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
