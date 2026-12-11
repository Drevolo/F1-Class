import { useMemo } from 'react';
import { Panel } from '@/ui/Panel';
import { StatBar } from '@/ui/StatBar';
import { Slider } from '@/ui/Slider';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { EngineSchematic } from '@/screens/Dyno/EngineSchematic';
import { useAppStore } from '@/game/state/store';
import { PARTS, getPartsBySlot } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS, getInstalledSpecs } from '@/game/state/engine';
import { ENGINE_KITS_1985 } from '@/game/data/engineKits';
import { getDynoCurve } from '@/game/sim';
import { getEngineProfile } from '@/game/sim/engineProfile';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';

const typedRules = rules as Rules;

const SLOT_LABELS: Record<string, string> = {
  block: 'Bloco',
  head: 'Cabeçote',
  pistons: 'Pistões',
  crankshaft: 'Virabrequim',
  intake: 'Admissão',
  turbo: 'Turbo',
  exhaust: 'Escape',
  ecu: 'Ignição/ECU',
  radiator: 'Radiador',
  oilPump: 'Bomba de óleo',
};

const PRESETS = {
  segura: { afr: 12.5, advanceDeg: 28, boostTarget: 0.8, redlineRpm: 10500 },
  agressiva: { afr: 13.2, advanceDeg: 32, boostTarget: 2.8, redlineRpm: 11200 },
  quali: { afr: 12.0, advanceDeg: 34, boostTarget: 3.8, redlineRpm: 12000 },
} as const;

export function WorkshopScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const setEnginePart = useAppStore((s) => s.setEnginePart);
  const setTuning = useAppStore((s) => s.setTuning);
  const resetEngineWear = useAppStore((s) => s.resetEngineWear);
  const applyEngineKit = useAppStore((s) => s.applyEngineKit);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const power = specs.reduce((a, p) => a + p.basePower, 0);
  const torque = specs.reduce((a, p) => a + p.baseTorque, 0);
  const weight = specs.reduce((a, p) => a + p.weightKg, 0);
  const cost = specs.reduce((a, p) => a + p.cost, 0);
  const maxBoost = Math.max(0, ...specs.map((p) => p.boostMax));

  return (
    <div>
      <ScreenHeader
        eyebrow="BANCADA 01 / MONTAGEM"
        title="Montagem do Motor"
        right={<span className="page-tag red">{profile.aspiration === 'turbo' ? 'TURBO' : 'ASPIRADO'}</span>}
      />
      <div className="screen-grid">
        <Panel title="Montagem do Motor (F1 1985)" right={<span className="muted">Troca peças e kit</span>}>
          <label className="part-row" style={{ marginBottom: 12 }}>
            <span className="part-label">Kit 1985</span>
            <select className="select" defaultValue="" onChange={(e) => { if (e.target.value) applyEngineKit(e.target.value); }}>
              <option value="">Selecionar kit...</option>
              {ENGINE_KITS_1985.map((k) => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </select>
          </label>
          <div className="parts-list">
            {DEFAULT_ENGINE_SLOTS.map((slot) => {
              const options = getPartsBySlot(slot);
              const current = engine.parts[slot]?.specId ?? '';
              return (
                <label key={slot} className="part-row">
                  <span className="part-label">{SLOT_LABELS[slot] ?? slot}</span>
                  <select className="select" value={current} onChange={(e) => setEnginePart(slot, e.target.value)}>
                    {options.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Motor / Visual da Configuração" right={<span className="muted">Muda com as peças</span>}>
            <EngineSchematic
              profile={profile}
              boostTarget={engine.boostTarget}
              afr={engine.afr}
              advanceDeg={engine.advanceDeg}
              redlineRpm={profile.redlineRpm}
              peakPowerCv={curve.peakPowerCv}
            />
            <div className="engine-profile-strip">
              <span className="profile-tag"><strong>ID</strong>{profile.label}</span>
              <span className="profile-tag"><strong>Cil.</strong>{profile.cylinders} ({profile.layout})</span>
              <span className="profile-tag"><strong>Indução</strong>{profile.induction === 'carbs' ? 'Carburadores' : 'Injeção'}</span>
              <span className={`profile-tag ${profile.aspiration === 'turbo' ? 'hot' : 'good'}`}><strong>Boost</strong>{profile.aspiration === 'turbo' ? `${engine.boostTarget.toFixed(1)}/${profile.boostCap.toFixed(1)} bar` : 'NA'}</span>
              <span className="profile-tag"><strong>Redline</strong>{profile.redlineRpm} rpm</span>
            </div>
          </Panel>

          <Panel title="Ajustes (Oficina)" right={<button className="btn" type="button" onClick={resetEngineWear}>Zerar desgaste</button>}>
            <div className="actions" style={{ marginBottom: 10 }}>
              <button className="btn" type="button" onClick={() => setTuning(PRESETS.segura)}>Preset seguro</button>
              <button className="btn" type="button" onClick={() => setTuning(PRESETS.agressiva)}>Preset agressivo</button>
              <button className="btn" type="button" onClick={() => setTuning(PRESETS.quali)}>Preset quali</button>
            </div>
            <Slider label="Mistura (AFR)" value={engine.afr} min={11.0} max={14.5} step={0.1} onChange={(v) => setTuning({ afr: v })} />
            <Slider label="Avanço de ignição" value={engine.advanceDeg} min={20} max={40} step={1} unit="°" onChange={(v) => setTuning({ advanceDeg: v })} />
            <Slider label="Boost alvo" value={engine.boostTarget} min={0} max={5.5} step={0.1} unit="bar" onChange={(v) => setTuning({ boostTarget: v })} />
            <Slider label="Limite de giro" value={engine.redlineRpm} min={7000} max={13000} step={100} unit="rpm" onChange={(v) => setTuning({ redlineRpm: v })} />
            <p className="hint">1985: 1.5L turbo ou 3.0L aspirado. Boost alto dá potência e risco real de quebra.</p>
            {maxBoost <= 0 && engine.boostTarget > 0 ? <p className="hint" style={{ color: 'var(--amber)' }}>Motor aspirado: boost não gera ganho.</p> : null}
            {engine.redlineRpm > profile.redlineRpm ? <p className="hint" style={{ color: 'var(--amber)' }}>Redline limitada pelas peças para {profile.redlineRpm} rpm (ajuste/peças definem o corte real).</p> : null}
          </Panel>

          <Panel title="Resumo do Conjunto">
            <div className="stats">
              <div className="stat"><span className="stat-k">Potência base</span><span className="stat-v">{power} cv</span></div>
              <div className="stat"><span className="stat-k">Torque base</span><span className="stat-v">{torque} Nm</span></div>
              <div className="stat"><span className="stat-k">Pico estim. (dyno)</span><span className="stat-v">{curve.peakPowerCv.toFixed(0)} cv</span></div>
              <div className="stat"><span className="stat-k">Peso / Custo</span><span className="stat-v">{weight.toFixed(1)} kg / ${cost}</span></div>
            </div>
            <div className="wear-list">
              {DEFAULT_ENGINE_SLOTS.map((slot) => {
                const inst = engine.parts[slot];
                if (!inst) return null;
                const spec = PARTS.find((p) => p.id === inst.specId);
                const dmg = inst.damage;
                const color = dmg >= 0.9 ? 'red' : dmg >= 0.7 ? 'amber' : 'green';
                return <StatBar key={slot} label={spec?.name ?? slot} value={dmg} max={1} color={color} showValue={`${(dmg * 100).toFixed(1)}%`} />;
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
