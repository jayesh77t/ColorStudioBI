import React, { useId } from 'react';

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Appended to the displayed value, e.g. "px". */
  unit?: string;
  /** Overrides the displayed value text (also used for `aria-valuetext`). */
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

/** Range input with a programmatically associated label and live value readout. */
export const SliderField: React.FC<SliderFieldProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  format,
  onChange,
}) => {
  const id = useId();
  const display = format ? format(value) : `${value}${unit}`;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-slate-700">
          {label}
        </label>
        <output htmlFor={id} className="font-mono-code font-semibold text-slate-900 tabular-nums">
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer accent-slate-900"
      />
    </div>
  );
};
