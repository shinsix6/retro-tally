import { useState } from 'react'
import { AppShell } from './components/ui/AppShell.tsx'
import type { AppTab } from './components/ui/AppShell.tsx'
import { RetroBadge } from './components/ui/RetroBadge.tsx'
import { RetroCard } from './components/ui/RetroCard.tsx'

const TAB_COPY: Record<AppTab, { title: string; description: string }> = {
  tagihan: {
    title: 'Tagihan Bulan Ini',
    description:
      'Ringkasan tagihan Wi-Fi, jumlah terkumpul, dan status pembayaran penghuni akan tampil di sini.',
  },
  penghuni: {
    title: 'Daftar Penghuni',
    description:
      'Kelola penghuni aktif, nomor WhatsApp, dan saldo deposit yang tersimpan.',
  },
  riwayat: {
    title: 'Riwayat Tagihan',
    description:
      'Semua periode tagihan sebelumnya dan surplus pembulatan tersimpan di sini.',
  },
  pengaturan: {
    title: 'Pengaturan',
    description:
      'Atur nama kos, nominal tagihan, pembulatan, dan cadangan data.',
  },
}

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('tagihan')
  const copy = TAB_COPY[activeTab]

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
      <RetroCard className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{copy.title}</h2>
          <RetroBadge variant="belum-bayar">Segera Hadir</RetroBadge>
        </div>
        <p className="mt-2 text-sm">{copy.description}</p>
      </RetroCard>
    </AppShell>
  )
}

export default App
