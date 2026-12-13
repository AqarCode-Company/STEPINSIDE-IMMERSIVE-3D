import React from 'react';
import { Check, Search, Upload, X } from 'lucide-react';

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required,
  hint,
  error,
  className = '',
  children,
}) => {
  // Associate the label with the control even when the caller does not pass an
  // explicit id: without this the visible label is not programmatically linked,
  // so screen readers announce an unnamed field.
  const generatedId = React.useId();
  const controlId = htmlFor || `field-${generatedId}`;
  const errorId = `${controlId}-error`;
  const hintId = `${controlId}-hint`;

  let control = children;
  if (React.isValidElement(children)) {
    const childProps = children.props as Record<string, unknown>;
    const describedBy = [
      error ? errorId : hint ? hintId : null,
      (childProps['aria-describedby'] as string | undefined) || null,
    ]
      .filter(Boolean)
      .join(' ');
    control = React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
      id: (childProps['id'] as string | undefined) || controlId,
      ...(required ? { 'aria-required': true } : {}),
      ...(error ? { 'aria-invalid': true } : {}),
      ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    });
  }

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={controlId}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          {label}
          {required && <span className="text-blue-600 dark:text-blue-400 ms-0.5">*</span>}
        </label>
      )}
      {control}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export interface TextInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md';
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ size = 'md', error, leftIcon, rightSlot, className = '', containerClassName = '', ...props }, ref) => {
    const heightClass = size === 'sm' ? 'py-1.5 text-xs min-h-[32px]' : 'py-2.5 text-sm min-h-[42px]';
    const paddingStart = leftIcon ? 'ps-9' : size === 'sm' ? 'ps-3' : 'ps-3.5';
    const paddingEnd = rightSlot ? 'pe-9' : size === 'sm' ? 'pe-3' : 'pe-3.5';

    return (
      <div className={`relative flex items-center ${containerClassName}`}>
        {leftIcon && (
          <span className="pointer-events-none absolute start-3 flex items-center text-slate-500">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          {...props}
          className={`w-full rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50 ${heightClass} ${paddingStart} ${paddingEnd} ${
            error
              ? 'border-red-500 dark:border-red-500'
              : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
          } ${className}`}
        />
        {rightSlot && <span className="absolute end-2.5 flex items-center">{rightSlot}</span>}
      </div>
    );
  }
);
TextInput.displayName = 'TextInput';

export interface SearchInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  size?: 'sm' | 'md';
  autoFocus?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  size = 'sm',
  autoFocus,
  className = '',
  ariaLabel,
}) => (
  <TextInput
    type="text"
    size={size}
    autoFocus={autoFocus}
    value={value}
    aria-label={ariaLabel || placeholder}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    containerClassName={className}
    leftIcon={<Search className="w-3.5 h-3.5" />}
    rightSlot={
      value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="p-0.5 rounded text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : null
    }
  />
);

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ error, className = '', ...props }, ref) => (
    <textarea
      ref={ref}
      {...props}
      className={`w-full rounded-lg border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50 ${
        error
          ? 'border-red-500 dark:border-red-500'
          : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
      } ${className}`}
    />
  )
);
Textarea.displayName = 'Textarea';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  error,
  disabled = false,
  className = '',
}) => (
  <div className={className}>
    <label
      className={`inline-flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span className="relative flex items-center justify-center mt-0.5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-1 ${
            checked
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700'
          }`}
        >
          {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
        </span>
      </span>
      <span className="leading-relaxed">{label}</span>
    </label>
    {error && (
      <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
        {error}
      </p>
    )}
  </div>
);

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  className = '',
}) => {
  const trackSize = size === 'sm' ? 'w-8 h-4.5' : 'w-10 h-5.5';
  const thumbSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const translateOn = size === 'sm' ? 'translate-x-3.5 rtl:-translate-x-3.5' : 'translate-x-4.5 rtl:-translate-x-4.5';

  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      {(label || description) && (
        <div className="min-w-0">
          {label && <div className="text-xs font-medium text-slate-700 dark:text-slate-200">{label}</div>}
          {description && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{description}</div>
          )}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex items-center shrink-0 rounded-full border border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 cursor-pointer ${trackSize} ${
          checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-150 ms-0.5 ${thumbSize} ${
            checked ? translateOn : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
};

export interface RangeSliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  layout?: 'stacked' | 'inline';
  sliderWidthClass?: string;
  className?: string;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 0.05,
  formatValue,
  onChange,
  layout = 'stacked',
  sliderWidthClass = 'w-full',
  className = '',
}) => {
  // Fall back to a generated id so the <label> always points at the slider;
  // without it screen readers announce an unnamed range control.
  const generatedId = React.useId();
  const sliderId = id || `range-${generatedId}`;
  const formatted = formatValue ? formatValue(value) : String(value);

  if (layout === 'inline') {
    return (
      <div className={`flex items-center gap-1.5 text-xs ${className}`}>
        <label htmlFor={sliderId} className="text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {label}
        </label>
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`${sliderWidthClass} accent-blue-600 cursor-pointer`}
        />
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {formatted}
        </span>
      </div>
    );
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={sliderId} className="font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">{formatted}</span>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`${sliderWidthClass} accent-blue-600 cursor-pointer`}
      />
    </div>
  );
};

export interface FileDropzoneProps {
  label: string;
  fileName?: string;
  accept?: string;
  icon?: React.ReactNode;
  onFileSelect: (file: File) => void;
  onClear?: () => void;
  className?: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  label,
  fileName,
  accept,
  icon,
  onFileSelect,
  onClear,
  className = '',
}) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer">
      {icon || <Upload className="w-4 h-4 text-blue-600 shrink-0" />}
      <span className="truncate">{fileName || label}</span>
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelect(f);
        }}
      />
    </label>
    {fileName && onClear && (
      <button
        type="button"
        onClick={onClear}
        aria-label="Remove file"
        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);
