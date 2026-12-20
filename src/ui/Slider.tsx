interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step, unit, onChange }: SliderProps) {
  return (
    <label className="slider">
      <div className="slider-row">
        <span className="slider-label">{label}</span>
        <span className="slider-value">
          {value.toFixed(step < 1 ? 1 : 0)}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        className="slider-input" style={{backgroundImage:"linear-gradient(to right,#3263ac "+(100*(value-min)/(max-min))+"%,#cdc6b7 0)"}}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
