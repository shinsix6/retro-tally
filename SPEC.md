---
# SPEC.md — Kos Wi-Fi Payment Manager (v1)

## 1. Overview & Product Goals
An offline-first mobile Progressive Web App (PWA) designed to replace manual spreadsheet tracking for monthly boarding house (*kos*) Wi-Fi bill splitting.

### Core Objectives
1. **Zero-Friction Mobile Input:** Record exact payments in **1 tap** (`Bayar Pas`) without opening a keyboard, and handle overpayments/change via a quick-chip bottom sheet.
2. **Automated Split-Bill & Deposit Carry-Forward:** Automatically divide monthly ISP bills among active members with configurable upward rounding, while carrying member overpayments forward as automatic bill deductions next month.
3. **1-Click WhatsApp Transparency:** Generate personalized `wa.me` payment reminders for unpaid members and copyable plain-text status recaps for the kos WhatsApp group.
4. **100% Offline & Portable Data:** Store all data locally in IndexedDB via Dexie.js with persistent storage requests, `.csv` monthly reports, and `.json` full backup/restore.

---

## 2. Retro Visual Design System Specification

### 2.1 Color System & Contrast Matrix
All UI elements use four locked colors:
- **Retro Black (`#211951`):** Ink, icons, borders (`2px solid`), hard offset shadows.
- **Retro White (`#F0F3FF`):** Page canvas, card interiors, input fields.
- **Retro Blue (`#836FFF`):** Header banner, active navigation tab, deposit badges, secondary buttons.
- **Retro Green (`#15F5BA`):** Primary CTAs (`Bayar Pas`, `Simpan`), `LUNAS` badges, progress bars, surplus callouts.

### 2.2 Component Styling Rules
- **Corner Radius:** Sharp `0px` (`rounded-none`) across cards, buttons, badges, inputs, and bottom sheets for an authentic retro desktop/print aesthetic.
- **Borders:** Uniform `2px solid #211951` on all interactive and container elements.
- **Elevation:** Only action buttons are elevated. Buttons use a hard `2px 2px 0px #211951` shadow and shift `translate(2px, 2px)` with `shadow-none` on `:active`. Cards, summary panels, badges, inputs, selects, navigation bars, bottom sheets, toasts, and all other containers use `shadow-none`. No `4px` surface shadow, soft drop shadow, or blur is permitted.
- **Bottom Sheet Drawer:** Top border `3px solid #211951`, solid `#F0F3FF` surface, `shadow-none`, solid `#211951` backdrop overlay (`opacity-80` allowed ONLY on modal backdrop).
- **Status Badge Matrix (Solid Fills Only, localized):**
  - `LUNAS` / `PAID`: `bg-[#15F5BA] text-[#211951] border-2 border-[#211951]`
  - `BELUM BAYAR` / `UNPAID`: `bg-[#F0F3FF] text-[#211951] border-2 border-[#211951]`
  - `POTONG DEPOSIT` / `CREDIT APPLIED`: `bg-[#836FFF] text-[#F0F3FF] border-2 border-[#211951]`
  - `DIBEBASKAN` / `EXEMPT`: `bg-[#211951] text-[#F0F3FF] border-2 border-[#211951]`

### 2.3 Mobile Navigation Layout
- **Top Bar (`bg-[#836FFF] text-[#F0F3FF] border-b-2 border-[#211951]`):** Displays Kos Name, Offline/Ready indicator badge (`bg-[#15F5BA] text-[#211951]`), and quick period selector.
- **Main Scroll Area (`bg-[#F0F3FF] text-[#211951]`):** Single-column mobile container (`max-w-md mx-auto pb-24 px-4 pt-4`).
- **Fixed Bottom Navigation (`bg-[#F0F3FF] border-t-2 border-[#211951]`):** 4 equal tabs with active state highlighted in solid `bg-[#836FFF] text-[#F0F3FF]`:
  1. `Tagihan` (Current Period Dashboard & Member Payment List)
  2. `Penghuni` (Active/Inactive Member Directory & Credit Balances)
  3. `Riwayat` (Past Billing Periods & Cumulative Rounding Surplus)
  4. `Pengaturan` (Default Bill, Rounding Step, Payment Info, CSV/JSON Backup)

### 2.4 Localization (Bahasa Indonesia / English)
- `AppSetting.language` stores `'id' | 'en'` and defaults to `'id'`.
- All navigation tabs, screen labels, buttons, status badges, validation copy, WhatsApp reminder/recap templates, and CSV headers are sourced from `src/i18n/translations.ts` via the `useLanguage` hook.
- `SettingsPage` exposes a Language selector (`Bahasa Indonesia` / `English`) that persists immediately to Dexie `settings`.
- Month and date labels follow the active language (`Desember 2026` vs `December 2026`), while Rupiah amounts keep IDR formatting.

---

## 3. Database Schema (Dexie.js / IndexedDB)

Database Name: `KosWifiDB` (Version `1`)

### 3.1 `members`
Stores resident profiles and active deposit balances.
```typescript
export interface Member {
  id?: number;                // PK, auto-increment
  name: string;               // Display name (e.g., "Andi")
  room_number: string;        // Optional room label (e.g., "Kamar 04")
  phone: string;              // Optional WhatsApp number normalized to 628xxx
  credit_balance: number;     // Active deposit balance in IDR (default: 0)
  is_active: boolean;         // Active residents included in new billing periods
  created_at: string;         // ISO 8601 timestamp
}