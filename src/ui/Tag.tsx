import type { ReactNode } from 'react';

export type TagTone = 'cream' | 'navy' | 'yellow' | 'green' | 'red' | 'blue' | 'soft';

interface TagProps {
  children: ReactNode;
  tone?: TagTone;
  className?: string;
  title?: string;
}

export function Tag({ children, tone = 'cream', className, title }: TagProps) {
  return (
    <span className={`tag ${tone}${className ? ` ${className}` : ''}`} title={title}>
      {children}
    </span>
  );
}
