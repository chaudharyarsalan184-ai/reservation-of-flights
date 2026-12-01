import { useId, type ComponentProps, type ReactNode } from 'react';
// clsx, not tailwind-merge: these controls are used in client components (keeps ~8 KB off the
// client bundle). Padding and min-height live per control, so extra classes never conflict.
import { clsx as cn } from 'clsx';
import { Icon } from './icon';

/**
 * Form primitives. <Field> wires label, hint and error to the control with
 * aria-describedby / aria-invalid so screen readers announce them (WCAG 3.3.1, 3.3.2).
 */

export const controlClasses =
  'block w-full rounded-[var(--radius-control)] border border-border-strong bg-surface text-base text-fg ' +
  'placeholder:text-fg-subtle transition-[border-color,box-shadow] duration-150 ' +
  'hover:border-ink-500 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 ' +
  'aria-[invalid=true]:border-danger-600 aria-[invalid=true]:focus:ring-danger-600/15 ' +
  'disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-fg-subtle';

interface FieldRenderProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
}

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean;
  children: (props: FieldRenderProps) => ReactNode;
}

export function Field({
  label,
  hint,
  error,
  required,
  className,
  hideLabel,
  children,
}: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cn('text-sm font-semibold text-fg', hideLabel && 'sr-only')}>
        {label}
        {required ? (
          <span className="ml-0.5 text-danger-600" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      {children({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
      })}
      {hint && !error ? (
        <p id={hintId} className="text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-sm font-medium text-danger-600"
          role="alert"
        >
          <Icon name="alert" size={16} />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClasses, 'min-h-12 px-4', className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(controlClasses, 'min-h-32 px-4 py-3', className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select
        className={cn(controlClasses, 'min-h-12 appearance-none pr-11 pl-4', className)}
        {...props}
      >
        {children}
      </select>
      <Icon
        name="chevron-down"
        size={18}
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-fg-muted"
      />
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[0.9375rem] text-fg',
        className,
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-md border-border-strong accent-[var(--primary)]"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
