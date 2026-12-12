import { useEffect, useState } from 'react'
import { AppShell } from './components/ui/AppShell.tsx'
import type { AppTab } from './components/ui/AppShell.tsx'
import { seedDefaultSettings } from './db/seed.ts'
import { initStoragePersistence } from './db/storagePersist.ts'
import { useSettings } from './hooks/useSettings.ts'
import { CurrentBillPage } from './pages/CurrentBillPage.tsx'
import { MembersPage } from './pages/MembersPage.tsx'
import { HistoryPage } from './pages/HistoryPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('tagihan')
  const settings = useSettings()

  useEffect(() => {
    void seedDefaultSettings().catch((error: unknown) => {
      console.error('Failed to seed default settings.', error)
    })
    void initStoragePersistence().catch((error: unknown) => {
      console.error('Failed to request persistent storage.', error)
    })
  }, [])

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      kosName={settings?.kos_name ?? 'Kos Wi-Fi'}
    >
      {activeTab === 'tagihan' ? (
        <CurrentBillPage onOpenSettings={() => setActiveTab('pengaturan')} />
      ) : null}
      {activeTab === 'penghuni' ? <MembersPage /> : null}
      {activeTab === 'riwayat' ? <HistoryPage /> : null}
      {activeTab === 'pengaturan' ? <SettingsPage /> : null}
    </AppShell>
  )
}

export default App
