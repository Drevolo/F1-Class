import { useMemo } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { Metric } from '@/ui/Metric';
import { CarTopView } from './CarTopView';
import { useAppStore } from '@/game/state/store';
import { getInstalledSpecs } from '@/game/state/engine';
import { PARTS } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS } from '@/game/state/engine';
import { getTrackById } from '@/game/data/tracks';
import { getEngineProfile } from '@/game/sim';
import { DRIVER_NAME, TEAM_NAME, pad2 } from '@/app/presentation';

export function GarageScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const season = useAppStore((s) => s.save.season);
  const inventory = useAppStore((s) => s.save.inventory);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const entry = season.calendar.find((c) => c.round === season.round);
  const track = entry ? getTrackById(entry.trackId) : undefined;
  const stress = track?.stress ?? 0.75;
  const weight = Math.round(508 + specs.reduce((sum, s) => sum + s.weightKg, 0));
  const aero = Math.round(60 + (1 - stress) * 34);
  const grip = Math.round(68 + stress * 18);
  const aspiration = profile.aspiration === 'turbo' ? 'TURBO' : 'ASPIRADO';

  return (
    <ScreenFrame
      eyebrow="CARROS / MONTAGEM E ESTADO"
      title="Garagem de corrida"
      tags={<Tag tone="green">CARRO DISPONÍVEL</Tag>}
      footerLeft={`F1 CLASS • GARAGEM • TEMPORADA ${season.year}`}
      footerRight={`${pad2(inventory.length)} PEÇAS EM ESTOQUE`}
    >
      <div className="split wide-side">
        <Panel
          title={<>HALCYON 01 / {profile.layout} {aspiration}</>}
          right={<Tag tone="navy">{season.year} SEASON</Tag>}
        >
          <div className="car-stage"><CarTopView number="01" /></div>
          <div className="car-strip">
            <span>{TEAM_NAME} / {DRIVER_NAME}</span>
            <Tag tone="green">PRONTO PARA A PISTA</Tag>
          </div>
          <div className="metric-grid three">
            <Metric label="PESO" value={`${weight} kg`} note="COM PILOTO" noteTone="muted" />
            <Metric label="AERODINÂMICA" value={`${aero} / 100`} note={`PACOTE ${track?.name?.toUpperCase() ?? 'BASE'}`} />
            <Metric label="ADERÊNCIA" value={`${grip} / 100`} note="PNEUS DE CORRIDA" />
          </div>
        </Panel>

        <div className="stack">
          <Panel title="CONFIGURAÇÃO / CARRO 01" right={<Tag tone="navy">{season.year} SEASON</Tag>}>
            <div className="panel-scroll installed-list">
              {DEFAULT_ENGINE_SLOTS.map((slot, i) => {
                const inst = engine.parts[slot];
                const spec = PARTS.find((p) => p.id === inst?.specId);
                const damage = inst?.damage ?? 0;
                return (
                  <div className="installed-row" key={slot}>
                    <span className="installed-no">{pad2(i + 1)}</span>
                    <div className="installed-info">
                      <span className="installed-name">{spec?.name ?? '—'}</span>
                      <span className="installed-meta">{spec?.id ?? slot}</span>
                    </div>
                    <Tag tone={damage < 0.02 ? 'soft' : damage >= 0.7 ? 'red' : 'green'}>
                      {damage < 0.02 ? 'NOVO' : `${(damage * 100).toFixed(0)}%`}
                    </Tag>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="PILOTO / CONTRATO" right={<Tag tone="green">ATIVO</Tag>}>
            <div className="driver-profile">
              <span className="driver-k">PILOTO PRINCIPAL</span>
              <span className="driver-profile-name">{DRIVER_NAME}</span>
              <span className="driver-profile-meta">{TEAM_NAME} • contrato até {season.year}</span>
            </div>
            <div className="driver-stats">
              <div className="kv"><span className="kv-k">PESO</span><span className="kv-v">72 kg</span></div>
              <div className="kv"><span className="kv-k">ESTILO</span><span className="kv-v">Equilibrado</span></div>
              <div className="kv"><span className="kv-k">MORAL</span><span className="kv-v green">Alta</span></div>
            </div>
          </Panel>
        </div>
      </div>
    </ScreenFrame>
  );
}
