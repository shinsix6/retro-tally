import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  History,
  Receipt,
  Settings,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from './cn.ts'

export type AppTab = 'tagihan' | 'penghuni' | 'riwayat' | 'pengaturan'

const TABS: ReadonlyArray<{ key: AppTab; label: string; icon: LucideIcon }> = [
  { key: 'tagihan', label: 'Tagihan', icon: Receipt },
  { key: 'penghuni', label: 'Penghuni', icon: Users },
  { key: 'riwayat', label: 'Riwayat', icon: History },
  { key: 'pengaturan', label: 'Pengaturan', icon: Settings },
]

function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return isOnline
}

export interface AppShellProps {
  children: ReactNode
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  kosName?: string
  headerAccessory?: ReactNode
  isOnline?: boolean
  mainClassName?: string
}

export function AppShell({
  children,
  activeTab,
  onTabChange,
  kosName = 'Kos Wi-Fi',
  headerAccessory,
  isOnline,
  mainClassName,
}: AppShellProps) {
  const detectedOnline = useOnlineStatus()
  const online = isOnline ?? detectedOnline

  return (
    <div className="flex min-h-svh flex-col bg-retro-white text-retro-black">
      <header className="sticky top-0 z-40 border-b-2 border-retro-black bg-retro-blue text-retro-white">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Wifi size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
            <h1 className="truncate text-base font-bold uppercase tracking-wide">
              {kosName}
            </h1>
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-none border-2 border-retro-black px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide',
              online
                ? 'bg-retro-green text-retro-black'
                : 'bg-retro-black text-retro-white',
            )}
          >
            {online ? (
              <Wifi size={12} strokeWidth={2} aria-hidden="true" />
            ) : (
              <WifiOff size={12} strokeWidth={2} aria-hidden="true" />
            )}
            {online ? 'Siap Offline' : 'Mode Offline'}
          </span>
        </div>
        {headerAccessory ? (
          <div className="border-t-2 border-retro-black">
            <div className="mx-auto w-full max-w-md px-4 py-2">
              {headerAccessory}
            </div>
          </div>
        ) : null}
      </header>

      <main
        className={cn(
          'mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-4',
          mainClassName,
        )}
      >
        {children}
      </main>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-retro-black bg-retro-white"
      >
        <div className="mx-auto grid w-full max-w-md grid-cols-4">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = tab.key === activeTab

            return (
              <button
                key={tab.key}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTabChange(tab.key)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 border-r-2 border-retro-black px-1 py-2 text-[11px] font-bold uppercase tracking-wide transition-colors last:border-r-0',
                  isActive
                    ? 'bg-retro-blue text-retro-white'
                    : 'bg-retro-white text-retro-black',
                )}
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
