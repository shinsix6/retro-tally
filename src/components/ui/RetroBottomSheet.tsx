import { useEffect, useId } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { RetroButton } from './RetroButton.tsx'
import { cn } from './cn.ts'

export interface RetroBottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

export function RetroBottomSheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: RetroBottomSheetProps) {
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!open) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Tutup panel"
        onClick={onClose}
        className="absolute inset-0 bg-retro-black opacity-80"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'relative flex max-h-[90svh] w-full max-w-md flex-col rounded-none border-x-2 border-t-[3px] border-retro-black bg-retro-white text-retro-black',
          className,
        )}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-retro-black bg-retro-black px-4 py-3 text-retro-white">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-sm font-extrabold uppercase tracking-wide"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-0.5 text-xs font-medium"
              >
                {description}
              </p>
            ) : null}
          </div>
          <RetroButton
            variant="neutral"
            size="sm"
            aria-label="Tutup"
            onClick={onClose}
            className="shrink-0 px-2 py-1.5"
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </RetroButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {children}
        </div>
        {footer ? (
          <footer className="shrink-0 border-t-2 border-retro-black bg-retro-white px-4 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
