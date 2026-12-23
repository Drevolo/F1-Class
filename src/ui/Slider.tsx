interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}

/** Ajusta o valor em um passo, respeitando os limites e a precisão do passo. */
export function stepTrim(value: number, step: number, min: number, max: number, direction: -1 | 1): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Math.min(max, Math.max(min, Number((value + direction * step).toFixed(decimals))));
}

export function Slider({ label, value, min, max, step, unit, onChange }: SliderProps) {
  const down = stepTrim(value, step, min, max, -1);
  const up = stepTrim(value, step, min, max, 1);
  return (
    <div className="slider">
      <div className="slider-row">
        <span className="slider-label">{label}</span>
        <span className="slider-controls">
          <button type="button" className="slider-btn" aria-label={`Diminuir ${label}`}
            disabled={down === value} onClick={() => onChange(down)}>−</button>
          <span className="slider-value">
            {value.toFixed(step < 1 ? 1 : 0)}
            {unit ? ` ${unit}` : ''}
          </span>
          <button type="button" className="slider-btn" aria-label={`Aumentar ${label}`}
            disabled={up === value} onClick={() => onChange(up)}>+</button>
        </span>
      </div>
      <input
        className="slider-input" style={{backgroundImage:"linear-gradient(to right,#3263ac "+(100*(value-min)/(max-min))+"%,#cdc6b7 0)"}}
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
