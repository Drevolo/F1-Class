import type { ReactNode } from 'react';

interface ScreenFrameProps {
  eyebrow: string;
  title: string;
  tags?: ReactNode;
  footerLeft: string;
  footerRight: string;
  children: ReactNode;
}

export function ScreenFrame({ eyebrow, title, tags, footerLeft, footerRight, children }: ScreenFrameProps) {
  return (
    <>
      <div className="page-heading">
        <div className="page-heading-left">
          <div className="page-eyebrow">{eyebrow}</div>
          <h1 className="screen-title">{title}</h1>
        </div>
        {tags ? <div className="page-heading-right">{tags}</div> : null}
      </div>
      <div className="screen-body">{children}</div>
      <footer className="page-footer">
        <span>{footerLeft}</span>
        <span className="ok">{footerRight}</span>
      </footer>
    </>
  );
}
