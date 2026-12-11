import { useMemo, useState } from 'react';
import { Panel } from '@/ui/Panel';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useAppStore } from '@/game/state/store';
import { PARTS, getPartsBySlot } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS } from '@/game/state/engine';
import type { PartSpec } from '@/game/types';

const SLOT_LABELS: Record<string, string> = {
  block: 'Bloco', head: 'Cabeçote', pistons: 'Pistões', crankshaft: 'Virabrequim',
  intake: 'Admissão', turbo: 'Turbo', exhaust: 'Escape', ecu: 'Ignição/ECU',
  radiator: 'Radiador', oilPump: 'Bomba de óleo',
};

export function GarageScreen() {
  const save = useAppStore((s) => s.save);
  const buyPart = useAppStore((s) => s.buyPart);
  const installInventoryPart = useAppStore((s) => s.installInventoryPart);
  const [shopSlot, setShopSlot] = useState<string>('pistons');
  const [msg, setMsg] = useState<string>('');

  const options = useMemo(() => getPartsBySlot(shopSlot as PartSpec['slot']), [shopSlot]);

  const onBuy = (specId: string) => {
    const res = buyPart(specId);
    setMsg(res.message);
  };

  return (
    <div>
      <ScreenHeader
        eyebrow="BANCADA 03 / ESTOQUE"
        title="Garagem & Peças"
        right={<span className="page-tag navy">SALDO $ {save.team.cash.toLocaleString('pt-BR')}</span>}
      />
      <div className="screen-grid">
        <Panel title="Motor instalado">
          <div className="parts-list">
            {DEFAULT_ENGINE_SLOTS.map((slot) => {
              const inst = save.engine.parts[slot];
              const spec = PARTS.find((p) => p.id === inst?.specId);
              return (
                <div key={slot} className="part-row">
                  <span className="part-label">{SLOT_LABELS[slot] ?? slot}</span>
                  <div className="installed-part">
                    <div className="installed-name">{spec?.name ?? '-'}</div>
                    <div className="installed-meta">
                      dano {(inst?.damage ?? 0) * 100 < 0.01 ? '0.0' : ((inst?.damage ?? 0) * 100).toFixed(1)}% ·
                      qual. x{(inst?.quality ?? 1).toFixed(3)} · tol. {(inst?.hiddenTolerance ?? 0).toFixed(3)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Loja de peças" right={<span className="muted">Compra vai para o estoque</span>}>
            <label className="part-row" style={{ marginBottom: 10 }}>
              <span className="part-label">Categoria</span>
              <select className="select" value={shopSlot} onChange={(e) => setShopSlot(e.target.value)}>
                {DEFAULT_ENGINE_SLOTS.map((s) => (
                  <option key={s} value={s}>{SLOT_LABELS[s]}</option>
                ))}
              </select>
            </label>
            <div className="shop-list">
              {options.map((p) => (
                <div key={p.id} className="shop-row">
                  <div>
                    <div className="shop-name">{p.name}</div>
                    <div className="shop-meta">${p.cost} · {p.basePower}cv/{p.baseTorque}Nm · rpm {p.rpmLimit} · desgaste base {p.baseWear}</div>
                  </div>
                  <button className="btn" type="button" onClick={() => onBuy(p.id)}>Comprar</button>
                </div>
              ))}
            </div>
            {msg ? <p className="hint" style={{ marginTop: 10 }}>{msg}</p> : null}
          </Panel>

          <Panel title={`Estoque (${save.inventory.length})`}>
            {save.inventory.length === 0 ? (
              <p className="muted">Nenhuma peça no estoque. Compre na loja acima.</p>
            ) : (
              <div className="shop-list">
                {save.inventory.map((inst, i) => {
                  const spec = PARTS.find((p) => p.id === inst.specId);
                  if (!spec) return null;
                  return (
                    <div key={`${inst.specId}-${i}`} className="shop-row">
                      <div>
                        <div className="shop-name">{spec.name}</div>
                        <div className="shop-meta">
                          slot: {SLOT_LABELS[spec.slot] ?? spec.slot} · dano {(inst.damage * 100).toFixed(1)}% · qual. x{inst.quality.toFixed(3)}
                        </div>
                      </div>
                      <button className="btn" type="button" onClick={() => installInventoryPart(spec.slot, i)}>Instalar</button>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
