import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/space-grotesk/latin-400.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import './index.css'
import App from './App.tsx'
import { initStoragePersistence } from './db/storagePersist.ts'
import { seedDefaultSettings } from './db/seed.ts'

async function bootstrap() {
  await initStoragePersistence()
  await seedDefaultSettings()
}

void bootstrap()
  .catch((error: unknown) => {
    console.error('Failed to initialize the local database.', error)
  })
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
