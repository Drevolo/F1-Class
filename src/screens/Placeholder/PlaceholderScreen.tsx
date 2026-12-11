import { Panel } from '@/ui/Panel';
import { ScreenHeader } from '@/ui/ScreenHeader';

interface Props {
  title: string;
  description?: string;
}

export function PlaceholderScreen({ title, description }: Props) {
  const eyebrow = title === 'P&D' ? 'DESENVOLVIMENTO / FUTURO' : 'MÓDULO';
  return (
    <div>
      <ScreenHeader eyebrow={eyebrow} title={title} right={<span className="page-tag navy">EM BREVE</span>} />
      <div className="placeholder-grid">
        <Panel title={title}>
          <p className="placeholder">{description ?? 'Em construção.'}</p>
        </Panel>
        <Panel title="Status">
          <p className="placeholder">Módulo planejado para uma fase futura. A navegação e o shell seguem o padrão do Visual.pen.</p>
        </Panel>
      </div>
    </div>
  );
}
