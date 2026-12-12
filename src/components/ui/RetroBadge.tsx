import type { ComponentProps } from 'react'
import { cn } from './cn.ts'

export type RetroBadgeVariant =
  | 'lunas'
  | 'belum-bayar'
  | 'potong-deposit'
  | 'dibebaskan'
  | 'deposit'

const VARIANT_STYLES: Record<
  RetroBadgeVariant,
  { className: string; label: string }
> = {
  lunas: {
    className: 'bg-retro-green text-retro-black',
    label: 'LUNAS',
  },
  'belum-bayar': {
    className: 'bg-retro-white text-retro-black',
    label: 'BELUM BAYAR',
  },
  'potong-deposit': {
    className: 'bg-retro-blue text-retro-white',
    label: 'POTONG DEPOSIT',
  },
  dibebaskan: {
    className: 'bg-retro-black text-retro-white',
    label: 'DIBEBASKAN',
  },
  deposit: {
    className: 'bg-retro-blue text-retro-white',
    label: 'DEPOSIT',
  },
}

export type RetroBadgeProps = ComponentProps<'span'> & {
  variant: RetroBadgeVariant
}

export function RetroBadge({
  variant,
  className,
  children,
  ...props
}: RetroBadgeProps) {
  const style = VARIANT_STYLES[variant]

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-none border-2 border-retro-black px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide',
        style.className,
        className,
      )}
      {...props}
    >
      {children ?? style.label}
    </span>
  )
}
