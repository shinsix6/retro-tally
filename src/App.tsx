import { Database, Wifi } from 'lucide-react'

function App() {
  return (
    <div className="min-h-svh bg-retro-white text-retro-black">
      <header className="border-b-2 border-retro-black bg-retro-blue text-retro-white">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Wifi size={22} strokeWidth={2} aria-hidden="true" />
            <h1 className="text-base font-bold uppercase tracking-wide">
              Kos Wi-Fi
            </h1>
          </div>
          <span className="border-2 border-retro-black bg-retro-green px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-retro-black">
            Siap Offline
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-6">
        <section className="border-2 border-retro-black bg-retro-white p-4 shadow-retro-card">
          <div className="flex items-center gap-2">
            <Database size={20} strokeWidth={2} aria-hidden="true" />
            <h2 className="text-lg font-bold">Kerangka Aplikasi</h2>
          </div>
          <p className="mt-2 text-sm">
            Token desain retro, font, dan dukungan offline sudah aktif. Modul
            tagihan dan data penghuni menyusul di tahap berikutnya.
          </p>
          <p className="numeric mt-3 text-sm">Rp0</p>
        </section>
      </main>
    </div>
  )
}

export default App
