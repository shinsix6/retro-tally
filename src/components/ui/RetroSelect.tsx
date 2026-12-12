import { useId } from 'react'
import type { ComponentProps } from 'react'
import { ChevronDown, CircleAlert } from 'lucide-react'
import { cn } from './cn.ts'

export type RetroSelectProps = ComponentProps<'select'> & {
  label?: string
  hint?: string
  error?: string
  containerClassName?: string
}

export function RetroSelect({
  label,
  hint,
  error,
  id,
  className,
  containerClassName,
  children,
  ...props
}: RetroSelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = error ? `${selectId}-error` : undefined
  const hintId = hint && !error ? `${selectId}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-1 block text-xs font-extrabold uppercase tracking-wide"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'w-full appearance-none rounded-none border-2 border-retro-black bg-retro-white px-3 py-2 pr-9 text-sm font-medium text-retro-black',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-retro-blue focus-visible:ring-offset-2 focus-visible:ring-offset-retro-white',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-retro-black"
        />
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 flex items-center gap-1 text-xs font-bold"
        >
          <CircleAlert size={14} strokeWidth={2} aria-hidden="true" />
          {error}
        </p>
      ) : null}
      {hintId ? (
        <p id={hintId} className="mt-1 text-xs font-medium">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
