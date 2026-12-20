import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { StatBar } from '@/ui/StatBar';
import { PARTS } from '@/game/data/parts';
import type { EnduranceResult } from '@/game/sim';
import { pad2 } from '@/app/presentation';

interface DynoResultProps {
  result: EnduranceResult | null;
  applied: boolean;
  onApply: () => void;
  onReset: () => void;
}

export function DynoResult({ result, applied, onApply, onReset }: DynoResultProps) {
  const worst = result
    ? Object.entries(result.finalParts)
        .map(([slot, part]) => ({ slot, part, spec: PARTS.find((p) => p.id === part.specId) }))
        .sort((a, b) => b.part.damage - a.part.damage)
        .slice(0, 4)
    : [];

  return (
    <Panel
      title="RESULTADO / BANCADA"
      right={<Tag tone={!result ? 'soft' : result.failed ? 'red' : 'green'}>{result ? (result.failed ? 'FALHA' : 'APROVADO') : 'EM ESPERA'}</Tag>}
    >
      {!result ? (
        <div className="dyno-idle">
          <span className="dyno-idle-k">NENHUM ENSAIO EXECUTADO</span>
          <p className="hint">Rode o teste de resistência para medir desgaste, temperatura e risco de falha.</p>
        </div>
      ) : (
        <>
          <div className={result.failed ? 'result-badge bad' : 'result-badge good'}>
            {result.failed
              ? `FALHA NA VOLTA ${result.completedLaps} / ${pad2(result.completedLaps)}`
              : `SEM FALHA EM ${result.completedLaps} VOLTAS`}
          </div>
          <div className="dyno-wear">
            {worst.map(({ slot, part, spec }) => {
              const damage = part.damage;
              return (
                <StatBar
                  key={slot}
                  label={spec?.name ?? slot}
                  value={damage}
                  max={1}
                  color={damage >= 0.9 ? 'red' : damage >= 0.7 ? 'amber' : 'green'}
                  showValue={`${(damage * 100).toFixed(1)}%`}
                />
              );
            })}
          </div>
          {result.failureReport ? (
            <p className="hint warn">{result.failureReport.cause}</p>
          ) : null}
          <div className="actions">
            <button className="btn btn-primary btn-sm" type="button" onClick={onApply} disabled={applied}>
              {applied ? 'DESGASTE APLICADO' : 'APLICAR DESGASTE'}
            </button>
            <button className="btn btn-sm" type="button" onClick={onReset}>REVISAR NA GARAGEM</button>
          </div>
        </>
      )}
    </Panel>
  );
}
