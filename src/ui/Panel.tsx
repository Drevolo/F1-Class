import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  children: ReactNode;
  right?: ReactNode;
}

export function Panel({ title, children, right }: PanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">{title}</div>
        {right ? <div className="panel-right">{right}</div> : null}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}
