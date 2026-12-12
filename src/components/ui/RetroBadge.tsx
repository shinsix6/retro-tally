import type { ComponentProps } from 'react'
import type { TranslationKey } from '../../i18n/translations.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { cn } from './cn.ts'

export type RetroBadgeVariant =
  | 'lunas'
  | 'belum-bayar'
  | 'potong-deposit'
  | 'dibebaskan'
  | 'deposit'

const VARIANT_STYLES: Record<
  RetroBadgeVariant,
  { className: string; labelKey: TranslationKey }
> = {
  lunas: {
    className: 'bg-retro-green text-retro-black',
    labelKey: 'badge.paid',
  },
  'belum-bayar': {
    className: 'bg-retro-white text-retro-black',
    labelKey: 'badge.unpaid',
  },
  'potong-deposit': {
    className: 'bg-retro-blue text-retro-white',
    labelKey: 'badge.creditApplied',
  },
  dibebaskan: {
    className: 'bg-retro-black text-retro-white',
    labelKey: 'badge.exempt',
  },
  deposit: {
    className: 'bg-retro-blue text-retro-white',
    labelKey: 'badge.deposit',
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
  const { t } = useLanguage()
  const style = VARIANT_STYLES[variant]

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-none border-2 border-retro-black px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide shadow-none',
        style.className,
        className,
      )}
      {...props}
    >
      {children ?? t(style.labelKey)}
    </span>
  )
}
