import { Panel } from '@/ui/Panel';

interface Props {
  title: string;
  description: string;
}

export function PlaceholderScreen({ title, description }: Props) {
  return (
    <div className="screen-grid single">
      <Panel title={title}>
        <p className="muted">{description}</p>
      </Panel>
    </div>
  );
}
