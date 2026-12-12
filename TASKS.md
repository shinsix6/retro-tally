---

# task.md — Implementation Roadmap

## Phase 1: Project Scaffold, Retro Design Tokens & PWA Setup
- [x] **1.1** Initialize Vite + React + TypeScript project (`npm create vite@latest kos-wifi-pwa -- --template react-ts`).
- [x] **1.2** Install dependencies: `dexie`, `dexie-react-hooks`, `lucide-react`, and dev dependencies `tailwindcss`, `postcss`, `autoprefixer`, `vite-plugin-pwa`.
- [x] **1.3** Configure Tailwind CSS (`tailwind.config.js` & `src/index.css`) with strict retro color tokens:
  - `retro-black`: `#211951`
  - `retro-blue`: `#836FFF`
  - `retro-green`: `#15F5BA`
  - `retro-white`: `#F0F3FF`
- [x] **1.4** Bundle or configure geometric sans + monospace (`tabular-nums`) fonts and enforce global `#F0F3FF` background and `#211951` default text color.
- [x] **1.5** Configure `vite-plugin-pwa` in `vite.config.ts` with standalone display manifest (`theme_color: "#836FFF"`, `background_color: "#F0F3FF"`) and Workbox precaching for full offline support.
- [x] **1.6** Add `navigator.storage?.persist()` initialization utility in `src/db/storagePersist.ts`.

---

## Phase 2: Database Layer (`Dexie.js`) & Seed Configuration
- [x] **2.1** Define TypeScript interfaces in `src/types/models.ts` (`Member`, `BillingPeriod`, `PaymentRecord`, `AppSetting`, `BackupPayload`).
- [x] **2.2** Create `KosWifiDB` class and `db.version(1).stores(...)` in `src/db/database.ts` with indexes on `members`, `billing_periods`, `payment_records`, and `settings`.
- [x] **2.3** Create `src/db/seed.ts` to populate default `settings` (`kos_name`, `default_bill`, `rounding_step`, `payment_account`) on first launch without overwriting existing user values.

---

## Phase 3: Domain Services (Billing, Deposit & Rollback Engine)
- [x] **3.1** Implement currency & date formatting helpers in `src/services/formatters.ts` (`formatRupiah`, `formatPeriodLabel`, `normalizeIndoPhone`).
- [x] **3.2** Implement `src/services/billingService.ts`:
  - `calculateSplitBill(totalBill, memberCount, roundingStep)`
  - `createBillingPeriod(input)` with automatic `credit_balance` deduction and zero-due auto-paid handling.
  - `deleteBillingPeriod(periodId)` with safe `credit_applied` restoration back to members if an open period is deleted.
- [x] **3.3** Implement `src/services/paymentService.ts`:
  - `markAsExactPaid(recordId, method)` for 1-tap `Bayar Pas`.
  - `recordCustomPayment(input)` handling overpayment (`carried_forward` vs `returned`), partial payments, and rollback of prior carried-forward credits when editing a record.
  - `toggleExemptStatus(recordId)` and `resetPaymentRecord(recordId)`.
- [x] **3.4** Implement `src/services/memberService.ts` for adding, editing, toggling `is_active`, and manually adjusting `credit_balance`.

---

## Phase 4: Consistent Retro UI Kit (`src/components/ui/`)
- [x] **4.1** Build `RetroCard.tsx` (`bg-retro-white border-2 border-retro-black shadow-[4px_4px_0px_#211951]`).
- [x] **4.2** Build `RetroButton.tsx` with `primary` (`#15F5BA`), `secondary` (`#836FFF`), `neutral` (`#F0F3FF`), and `danger` (`#211951`) solid variants plus `:active` shadow press animation.
- [x] **4.3** Build `RetroBadge.tsx` with solid-fill status variants (`LUNAS`, `BELUM BAYAR`, `POTONG DEPOSIT`, `DIBEBASKAN`) and `2px solid #211951` borders.
- [x] **4.4** Build `RetroInput.tsx` and `RetroSelect.tsx` enforcing `#211951` borders and `#F0F3FF` backgrounds.
- [x] **4.5** Build `RetroBottomSheet.tsx` for mobile-friendly drawers with `#211951` top border and solid header bar.
- [x] **4.6** Build `AppShell.tsx` containing the `#836FFF` top header bar (with offline status indicator) and fixed 4-tab bottom navigation bar.

---

## Phase 5: Core Screens & Interactive Flows
- [x] **5.1** **Tagihan Screen (`src/pages/CurrentBillPage.tsx`):**
  - Period switcher dropdown + `"Buat Tagihan Bulan Baru"` modal/sheet.
  - Summary KPI card: Total Tagihan ISP, Terkumpul, Sisa Belum Bayar, and Surplus Pembulatan (`tabular-nums`).
  - Filter pills (`Semua`, `Belum Bayar`, `Lunas`) using solid `#836FFF` / `#F0F3FF` toggle styling.
  - Member payment list (`MemberPaymentRow.tsx`) with 1-tap **`Bayar Pas`** button (`#15F5BA`), **`WA`** reminder button (`#836FFF`), and tap-row trigger for the payment bottom sheet.
- [x] **5.2** **Payment Bottom Sheet (`src/components/features/PaymentBottomSheet.tsx`):**
  - Quick denomination chips (e.g., exact amount, nearest `Rp5.000`, `Rp50.000`, `Rp100.000`).
  - Live overpayment/underpayment calculator preview.
  - Radio toggle when overpayment `> 0`: **"Simpan jadi deposit bulan depan"** vs **"Kembalian sudah dikasih"**.
  - Payment method selector (`Transfer`, `Cash`, `QRIS`), notes field, and `"Reset Status"` action.
- [x] **5.3** **Penghuni Screen (`src/pages/MembersPage.tsx`):**
  - Add/Edit resident drawer (Name, Room Number, WhatsApp Number, Active toggle).
  - Display active `credit_balance` badge in solid `#836FFF` for members with deposit credit.
- [x] **5.4** **Riwayat Screen (`src/pages/HistoryPage.tsx`):**
  - Chronological list of past `billing_periods` showing collected totals, `LUNAS`/`BERJALAN` status, and cumulative rounding surplus.
  - Tap any past period to inspect its read-only/editable payment records.
- [x] **5.5** **Pengaturan Screen (`src/pages/SettingsPage.tsx`):**
  - Form for `kos_name`, `default_bill`, `rounding_step` (`100` / `500` / `1000`), and `payment_account` text.

---

## Phase 6: WhatsApp Templates, CSV Export & JSON Backup/Restore
- [x] **6.1** Implement `src/services/whatsappService.ts`:
  - `buildMemberReminderLink(record, period, settings)` generating `https://wa.me/...` URL.
  - `buildGroupRecapText(period, records, settings)` for clipboard copy with visual toast confirmation.
- [x] **6.2** Implement `src/services/exportService.ts`:
  - `exportPeriodToCsv(period, records)` with UTF-8 BOM download.
  - `exportFullBackupJson()` updating `last_backup_at` in `settings`.
  - `importFullBackupJson(file)` with schema validation and atomic DB restore.
- [x] **6.3** Wire CSV export, JSON backup/restore buttons in `Pengaturan`, and automatic post-period backup reminder banner on `Tagihan`.

---

## Phase 7: Offline Verification & Edge-Case QA
- [x] **7.1** Audit all components to confirm zero unapproved hex colors, zero colored borders, and consistent `2px solid #211951` styling.
- [x] **7.2** Test full user journey in Chrome DevTools Mobile Viewport (`375x812`) with **Network: Offline** enabled after initial load.
- [x] **7.3** Verify edge cases: "
  - Member with `credit_balance >= base_amount` auto-marks `LUNAS` on new period creation.
  - Editing a payment from `Rp50.000` (deposit) back to `Rp27.000` (exact) accurately deducts `Rp23.000` from `member.credit_balance`.
  - JSON backup -> clear IndexedDB -> JSON restore recovers all members, periods, deposits, and settings intact.