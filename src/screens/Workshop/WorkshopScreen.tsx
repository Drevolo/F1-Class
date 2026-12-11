import { Panel } from '@/ui/Panel';
import { StatBar } from '@/ui/StatBar';
import { Slider } from '@/ui/Slider';
import { useAppStore } from '@/game/state/store';
import { PARTS, getPartsBySlot } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS, getInstalledSpecs } from '@/game/state/engine';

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
  segura: { afr: 12.5, advanceDeg: 28, boostTarget: 0.8, redlineRpm: 7000 },
  agressiva: { afr: 13.9, advanceDeg: 36, boostTarget: 1.15, redlineRpm: 7400 },
} as const;

export function WorkshopScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const setEnginePart = useAppStore((s) => s.setEnginePart);
  const setTuning = useAppStore((s) => s.setTuning);
  const resetEngineWear = useAppStore((s) => s.resetEngineWear);

  const specs = getInstalledSpecs(engine);
  const power = specs.reduce((a, p) => a + p.basePower, 0);
  const torque = specs.reduce((a, p) => a + p.baseTorque, 0);
  const weight = specs.reduce((a, p) => a + p.weightKg, 0);
  const cost = specs.reduce((a, p) => a + p.cost, 0);

  return (
    <div className="screen-grid">
      <Panel title="Montagem do Motor">
        <div className="parts-list">
          {DEFAULT_ENGINE_SLOTS.map((slot) => {
            const options = getPartsBySlot(slot);
            const current = engine.parts[slot]?.specId ?? '';
            return (
              <label key={slot} className="part-row">
                <span className="part-label">{SLOT_LABELS[slot] ?? slot}</span>
                <select
                  className="select"
                  value={current}
                  onChange={(e) => setEnginePart(slot, e.target.value)}
                >
                  {options.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      </Panel>

      <div className="stack">
        <Panel title="Ajustes (Oficina)" right={<button className="btn" type="button" onClick={resetEngineWear}>Zerar desgaste</button>}>
          <div className="actions" style={{ marginBottom: 10 }}>
            <button className="btn" type="button" onClick={() => setTuning(PRESETS.segura)}>Preset seguro</button>
            <button className="btn" type="button" onClick={() => setTuning(PRESETS.agressiva)}>Preset agressivo</button>
          </div>
          <Slider label="Mistura (AFR)" value={engine.afr} min={11.5} max={14.5} step={0.1} onChange={(v) => setTuning({ afr: v })} />
          <Slider label="Avanço de ignição" value={engine.advanceDeg} min={20} max={40} step={1} unit="°" onChange={(v) => setTuning({ advanceDeg: v })} />
          <Slider label="Boost alvo" value={engine.boostTarget} min={0} max={1.8} step={0.05} unit="bar" onChange={(v) => setTuning({ boostTarget: v })} />
          <Slider label="Limite de giro" value={engine.redlineRpm} min={5500} max={9000} step={100} unit="rpm" onChange={(v) => setTuning({ redlineRpm: v })} />
          <p className="hint">Mais potência costuma custar confiabilidade. O dinamômetro mostra o preço disso.</p>
        </Panel>

        <Panel title="Resumo do Conjunto">
          <div className="stats">
            <div className="stat"><span className="stat-k">Potência base</span><span className="stat-v">{power} cv</span></div>
            <div className="stat"><span className="stat-k">Torque base</span><span className="stat-v">{torque} Nm</span></div>
            <div className="stat"><span className="stat-k">Peso</span><span className="stat-v">{weight.toFixed(1)} kg</span></div>
            <div className="stat"><span className="stat-k">Custo peças</span><span className="stat-v">${cost}</span></div>
          </div>
          <div className="wear-list">
            {DEFAULT_ENGINE_SLOTS.map((slot) => {
              const inst = engine.parts[slot];
              if (!inst) return null;
              const spec = PARTS.find((p) => p.id === inst.specId);
              const dmg = inst.damage;
              const color = dmg >= 0.9 ? 'red' : dmg >= 0.7 ? 'amber' : 'green';
              return (
                <StatBar
                  key={slot}
                  label={spec?.name ?? slot}
                  value={dmg}
                  max={1}
                  color={color}
                  showValue={`${(dmg * 100).toFixed(1)}%`}
                />
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}
