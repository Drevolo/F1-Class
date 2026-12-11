import type { ReactNode } from 'react';

interface PanelProps {
  title: ReactNode;
  children: ReactNode;
  right?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Panel({ title, children, right, className, bodyClassName }: PanelProps) {
  return (
    <section className={`panel${className ? ` ${className}` : ''}`}>
      <div className="panel-header">
        <div className="panel-title">{title}</div>
        {right ? <div className="panel-right">{right}</div> : null}
      </div>
      <div className={`panel-body${bodyClassName ? ` ${bodyClassName}` : ''}`}>{children}</div>
    </section>
  );
}
