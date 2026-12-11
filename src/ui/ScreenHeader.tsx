interface Props {
  eyebrow: string;
  title: string;
  right?: React.ReactNode;
}

export function ScreenHeader({ eyebrow, title, right }: Props) {
  return (
    <div className="page-heading">
      <div className="page-heading-left">
        <div className="page-eyebrow">{eyebrow}</div>
        <h1 className="screen-title">{title}</h1>
      </div>
      {right ? <div className="page-heading-right">{right}</div> : null}
    </div>
  );
}
