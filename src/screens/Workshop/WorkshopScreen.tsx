import { useMemo, useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { Slider } from '@/ui/Slider';
import { EngineSchematic } from '@/screens/Dyno/EngineSchematic';
import { useAppStore } from '@/game/state/store';
import { PARTS, getPartsBySlot } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS, getEffectiveInstalledSpecs } from '@/game/state/engine';
import { ENGINE_KITS_1985 } from '@/game/data/engineKits';
import { getDynoCurve, getEngineProfile } from '@/game/sim';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';
import type { PartSpec } from '@/game/types';
import { money, pad2 } from '@/app/presentation';

const typedRules = rules as Rules;
const TABS: Array<{ slot: PartSpec['slot']; label: string }> = [
  { slot: 'block', label: 'Bloco' },
  { slot: 'head', label: 'Cabeçote' },
  { slot: 'intake', label: 'Admissão' },
  { slot: 'turbo', label: 'Turbo' },
  { slot: 'pistons', label: 'Pistões' },
];

export function WorkshopScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const research = useAppStore((s) => s.save.research);
  const setEnginePart = useAppStore((s) => s.setEnginePart);
  const setTuning = useAppStore((s) => s.setTuning);
  const applyEngineKit = useAppStore((s) => s.applyEngineKit);
  const [tab, setTab] = useState<PartSpec['slot']>('block');
  const [msg, setMsg] = useState('');

  const specs = useMemo(() => getEffectiveInstalledSpecs(engine, research), [engine, research]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const options = useMemo(() => getPartsBySlot(tab), [tab]);
  const installed = engine.parts[tab]?.specId;

  return (
    <ScreenFrame
      eyebrow="OFICINA / CONFIGURAÇÃO DO MOTOR"
      title="Bancada de motores"
      tags={<Tag tone="red">ACERTO EM EDIÇÃO</Tag>}
      footerLeft="F1 CLASS • OFICINA DE CORRIDA • BUILD 0.1.0"
      footerRight="AUTOSAVE ON"
    >
      <div className="split">
        <div className="stack tight">
          <Panel
            title={<>BANCADA / {profile.label.toUpperCase()}</>}
            right={<Tag tone={profile.aspiration === 'turbo' ? 'red' : 'navy'}>{profile.aspiration === 'turbo' ? 'V6 TURBO' : 'ASPIRADO'}</Tag>}
          >
            <div className="workbench">
              <EngineSchematic
                profile={profile}
                boostTarget={engine.boostTarget}
                afr={engine.afr}
                advanceDeg={engine.advanceDeg}
                redlineRpm={profile.redlineRpm}
                peakPowerCv={curve.peakPowerCv}
              />
            </div>
            <div className="engine-status">
              <span className="engine-status-k">POTÊNCIA <strong>{curve.peakPowerCv.toFixed(0)} CV</strong></span>
              <span className="engine-status-k">TORQUE <strong>{curve.peakTorqueNm.toFixed(0)} NM</strong></span>
              <span className="engine-status-k">CORTE <strong>{profile.redlineRpm} RPM</strong></span>
            </div>
            <label className="kit-row">
              <span className="kit-label">KIT 1985</span>
              <select
                className="select"
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  applyEngineKit(e.target.value);
                  setMsg('Kit aplicado ao motor.');
                }}
              >
                <option value="">Selecionar kit...</option>
                {ENGINE_KITS_1985.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </label>
          </Panel>

          <Panel title="CONFIGURAÇÃO / BLOCO" right={<Tag tone="soft">{pad2(options.length)} OPÇÕES</Tag>}>
            <div className="config-tabs">
              {TABS.map((item) => (
                <button
                  key={item.slot}
                  type="button"
                  className={`config-tab${tab === item.slot ? ' active' : ''}`}
                  onClick={() => setTab(item.slot)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="config-options">
              {options.map((part) => {
                const active = part.id === installed;
                return (
                  <button
                    key={part.id}
                    type="button"
                    className={`option-card${active ? ' active' : ''}`}
                    onClick={() => {
                      setEnginePart(part.slot, part.id);
                      setMsg(`${part.name} instalada.`);
                    }}
                  >
                    <span className="option-head">
                      <span className="option-name">{part.name}</span>
                      <span className="option-cost">{money(part.cost)}</span>
                    </span>
                    <span className="option-desc">
                      {part.basePower} cv • {part.baseTorque} Nm • conf. {(part.reliability * 100).toFixed(0)}%
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="ACERTO / MOTOR" right={<Tag tone="yellow">EM EDIÇÃO</Tag>}>
            <div className="tune-power">
              <span className="tune-power-k">POTÊNCIA ESTIMADA</span>
              <span className="tune-power-v">{curve.peakPowerCv.toFixed(0)}</span>
              <span className="tune-power-sub">CV @ {profile.redlineRpm} RPM</span>
            </div>
            <Slider label="Boost alvo" value={engine.boostTarget} min={0} max={5.5} step={0.1} unit="bar" onChange={(v) => setTuning({ boostTarget: v })} />
            <Slider label="Mistura (AFR)" value={engine.afr} min={11} max={14.5} step={0.1} onChange={(v) => setTuning({ afr: v })} />
            <Slider label="Avanço" value={engine.advanceDeg} min={20} max={40} step={1} unit="°" onChange={(v) => setTuning({ advanceDeg: v })} />
            <Slider label="Corte de giro" value={engine.redlineRpm} min={7000} max={13000} step={100} unit="rpm" onChange={(v) => setTuning({ redlineRpm: v })} />
            <button className="btn btn-primary btn-block" type="button" onClick={() => setMsg('Acerto salvo na configuração atual.')}>
              SALVAR ACERTO
            </button>
            <span className="hint">{msg || 'Boost alto entrega potência e aumenta o risco de quebra.'}</span>
          </Panel>

          <Panel title="PEÇAS INSTALADAS" right={<Tag tone="soft">{pad2(specs.length)} ITENS</Tag>}>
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
        </div>
      </div>
    </ScreenFrame>
  );
}
