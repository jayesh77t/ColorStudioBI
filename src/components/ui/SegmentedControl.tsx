import React from 'react';

export interface SegmentedOption<T extends string | number | boolean> {
  value: T;
  label: React.ReactNode;
  /** Accessible name when `label` is only an icon. */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string | number | boolean> {
  /** Accessible name for the whole group. */
  label: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  buttonClassName?: string;
}

/** Toggle-button group where exactly one option is active (exposed through `aria-pressed`). */
export function SegmentedControl<T extends string | number | boolean>({
  label,
  options,
  value,
  onChange,
  className = '',
  buttonClassName = 'py-1.5 text-xs',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`grid gap-1 rounded-lg bg-slate-100 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={active}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={`cursor-pointer rounded-md font-medium transition-colors ${buttonClassName} ${
              active ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
