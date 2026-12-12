import type { ComponentProps } from 'react'
import { cn } from './cn.ts'

export type RetroCardProps = ComponentProps<'div'>

export function RetroCard({ className, ...props }: RetroCardProps) {
  return (
    <div
      className={cn(
        'rounded-none border-2 border-retro-black bg-retro-white shadow-retro-card',
        className,
      )}
      {...props}
    />
  )
}
