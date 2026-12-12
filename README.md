# Retro Tally

An offline-first retro PWA for splitting shared Wi-Fi bills, tracking member deposits, and generating WhatsApp reminders. It replaces a spreadsheet with a simple tool to record who has paid, carry overpayments forward, and export reports. Everything is stored on the device, so it works without internet once loaded.

Built as a single-kos app. It does not handle multiple ledgers, expenses, backend APIs, or cloud accounts.

## What the app does

- Split a monthly ISP bill across active members, with optional rounding up.
- Record payments in one tap ("Bayar Pas") or with a custom amount.
- Carry overpayments forward as deposits and deduct them from next month's bill automatically.
- Mark members as paid, unpaid, or exempt, and filter the list by status.
- Send personalized WhatsApp reminders and copy a group recap.
- Export a monthly CSV report and back up or restore all data as JSON.
- Switch between Bahasa Indonesia (default) and English.

## Screens

- Tagihan: current period dashboard, summary totals, and the member payment list.
- Penghuni: member directory with active status and deposit balances.
- Riwayat: past billing periods and cumulative rounding surplus.
- Pengaturan: default bill, rounding step, payment info, language, and backup tools.

## Stack

- React 19 with TypeScript (strict mode)
- Vite build tool
- vite-plugin-pwa with Workbox for offline caching
- Tailwind CSS with a locked four-color retro palette
- Dexie.js over IndexedDB for local storage
- lucide-react for icons
- Space Grotesk and JetBrains Mono fonts

## Tech highlights

- Fully client side. No server, no login, no network calls.
- IndexedDB storage with a persistent storage request so data survives eviction.
- Pure TypeScript services for billing, payments, formatting, WhatsApp, and export, kept separate from UI code.
- Dexie live-query hooks so the UI updates as the database changes.
- Localized copy pulled from one translation dictionary, never hardcoded in components.
- Neo-brutalist retro design with sharp corners, 2px borders, and hard offset button shadows.

## Project structure

```text
src/
  db/          Dexie schema, seed data, storage persistence
  types/       Shared TypeScript interfaces
  services/    Billing, payment, member, whatsapp, export logic
  hooks/       Dexie live-query hooks and language hook
  i18n/        Translation dictionary and language state
  components/
    ui/        Retro primitives (Card, Button, Badge, Input, Select, BottomSheet, AppShell)
    features/  Feature components (payment row, payment sheet, member form, period sheets)
  pages/       CurrentBill, Members, History, Settings
public/        PWA icons and favicon
```

## Getting started

```bash
npm install
npm run dev
```

Build and preview the production PWA:

```bash
npm run build
npm run preview
```

Lint:

```bash
npm run lint
```

## Data and backups

All data lives in IndexedDB under the database name `RetroTallyDB`. There is no sync. Use the backup tools in Pengaturan to export a full JSON snapshot or import one, and export a monthly CSV report for sharing. Keep backups somewhere safe because clearing browser data removes the database.

## License

MIT. See [LICENSE](./LICENSE) for the full text. Copyright (c) 2026 shinsix6.
