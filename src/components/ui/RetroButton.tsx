import type { ComponentProps } from 'react'
import { cn } from './cn.ts'

export type RetroButtonVariant = 'primary' | 'secondary' | 'neutral' | 'danger'

export type RetroButtonSize = 'sm' | 'md'

const VARIANT_CLASSES: Record<RetroButtonVariant, string> = {
  primary: 'bg-retro-green text-retro-black',
  secondary: 'bg-retro-blue text-retro-white',
  neutral: 'bg-retro-white text-retro-black',
  danger: 'bg-retro-black text-retro-white',
}

const SIZE_CLASSES: Record<RetroButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
}

export type RetroButtonProps = ComponentProps<'button'> & {
  variant?: RetroButtonVariant
  size?: RetroButtonSize
  fullWidth?: boolean
}

export function RetroButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  ...props
}: RetroButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-none border-2 border-retro-black font-bold tracking-wide shadow-[2px_2px_0px_#211951] transition-transform',
        'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        'disabled:pointer-events-none disabled:border-retro-black disabled:bg-retro-white disabled:text-retro-black disabled:shadow-none',
        'motion-reduce:transition-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    />
  )
}
