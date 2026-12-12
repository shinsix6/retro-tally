import { useId } from 'react'
import type { ComponentProps } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from './cn.ts'

export type RetroInputProps = ComponentProps<'input'> & {
  label?: string
  hint?: string
  error?: string
  containerClassName?: string
}

export function RetroInput({
  label,
  hint,
  error,
  id,
  className,
  containerClassName,
  ...props
}: RetroInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = error ? `${inputId}-error` : undefined
  const hintId = hint && !error ? `${inputId}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs font-extrabold uppercase tracking-wide"
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full rounded-none border-2 border-retro-black bg-retro-white px-3 py-2 text-sm font-medium text-retro-black placeholder:text-retro-black placeholder:opacity-100',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-retro-blue focus-visible:ring-offset-2 focus-visible:ring-offset-retro-white',
          className,
        )}
        {...props}
      />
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
