# AGENTS.md — Kos Wi-Fi Payment Manager (Retro Offline PWA)

## 1. Project Identity & Stack
- **Application:** Offline-first mobile web application (PWA) for managing monthly boarding house (*kos*) Wi-Fi split-bill payments, member deposits/overpayments, WhatsApp reminders, and transparent CSV/JSON reporting.
- **Language & Localization:** The interface supports **Bahasa Indonesia (`id`, default)** and **English (`en`)**, persisted in `settings.language`. Every user-facing UI label, status badge, button, validation message, CSV header, and WhatsApp template MUST come from the translation dictionary in `src/i18n/translations.ts` via the `useLanguage` hook — never hardcode copy in components. Code identifiers, comments, and documentation MUST be in **English**.
- **Locked Tech Stack:**
  - **Framework:** React 19 + TypeScript (strict mode enabled)
  - **Build Tool:** Vite + `vite-plugin-pwa` (Workbox offline caching)
  - **Styling:** Tailwind CSS (configured strictly with custom retro design tokens)
  - **Local Database:** Dexie.js (IndexedDB wrapper)
  - **Icons:** `lucide-react` (using consistent `2px` stroke width)
- **Scope Boundary (v1):** Single-kos Wi-Fi split-bill management only. Do NOT implement multi-ledger (*kas kelas*), expense tracking, backend APIs, or cloud authentication in v1.

---

## 2. Strict Retro UI & Color Consistency Rules

Visual consistency is a hard requirement. Every component across every screen MUST adhere to the 4-color Neo-Brutalist / Retro palette below.

### 2.1 Approved Color Palette (Zero Exceptions)
Only these four hex values are permitted anywhere in CSS, Tailwind config, inline styles, or SVG fills/strokes:

| Token | Hex | Semantic Role |
| :--- | :--- | :--- |
| `--retro-white` | `#F0F3FF` | Primary app background, card surfaces, text inputs, `BELUM BAYAR` badge background |
| `--retro-black` | `#211951` | Primary text, icons, ALL borders, hard offset shadows, `DIBEBASKAN` badge background |
| `--retro-blue` | `#836FFF` | Main accent: top app bar, active bottom nav item, deposit/credit tags, secondary buttons |
| `--retro-green` | `#15F5BA` | Secondary accent: primary action buttons (`Simpan`, `Bayar Pas`), `LUNAS` badge, surplus highlights |

### 2.2 Banned Styling Patterns
- **NO non-palette Tailwind colors:** NEVER use `bg-gray-*`, `bg-slate-*`, `bg-zinc-*`, `bg-red-*`, `bg-emerald-*`, `text-gray-*`, `border-gray-*`, or standard `#FFFFFF` / `#000000`.
- **NO colored borders:** Every border on cards, buttons, inputs, modals, dividers, and badges MUST use `#211951` (`border-2 border-retro-black`). Never use blue, green, or white borders.
- **NO translucent backgrounds or gradients:** Status badges, buttons, and cards MUST use solid fills (`#15F5BA`, `#836FFF`, `#F0F3FF`, or `#211951`). Do NOT use opacity modifiers (`bg-retro-green/20`) or CSS gradients.
- **NO shadows on surfaces:** Only action buttons carry a shadow. Buttons MUST use the hard, zero-blur offset `shadow-[2px_2px_0px_#211951]` and press with `active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`. Cards, badges, inputs, selects, navigation bars, bottom sheets, toasts, and every other container MUST use `shadow-none` — no `4px` card shadow, no soft drop shadows, no blur.

### 2.3 Canonical Component Primitives
Build and reuse shared UI primitives in `src/components/ui/` rather than repeating raw utility classes:
- **`RetroCard`:** `bg-retro-white border-2 border-retro-black shadow-none rounded-none`
- **`RetroButton`:** `border-2 border-retro-black font-bold shadow-[2px_2px_0px_#211951] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-transform rounded-none` — this is the **only** primitive allowed to carry a shadow.
  - Variants: `primary` (`bg-retro-green text-retro-black`), `secondary` (`bg-retro-blue text-retro-white`), `neutral` (`bg-retro-white text-retro-black`), `danger` (`bg-retro-black text-retro-white`).
- **`RetroBadge`:** `shadow-none`, solid background, `border-2 border-retro-black px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide rounded-none`:
  - `LUNAS` / `PAID` -> `bg-retro-green text-retro-black`
  - `BELUM BAYAR` / `UNPAID` -> `bg-retro-white text-retro-black`
  - `DEPOSIT` / `POTONG SALDO` / `POTONG DEPOSIT` / `CREDIT APPLIED` -> `bg-retro-blue text-retro-white`
  - `DIBEBASKAN` / `EXEMPT` -> `bg-retro-black text-retro-white`
- **`RetroInput`:** `bg-retro-white text-retro-black border-2 border-retro-black px-3 py-2 font-medium focus:outline-none focus:bg-retro-green/10` -> *Correction: do not use `/10`; use `focus:ring-2 focus:ring-retro-blue` with solid `bg-retro-white`.*

### 2.4 Typography & Number Alignment
- Use a bold geometric sans-serif (`Space Grotesk` or `Plus Jakarta Sans` bundled locally/fallback sans-serif) for headings and UI labels, paired with `JetBrains Mono` / `tabular-nums` (`font-variant-numeric: tabular-nums`) on ALL Rupiah amounts, room numbers, and counts.

---

## 3. Architecture & Directory Boundaries

Keep business logic strictly decoupled from React components:

```text
src/
├── db/              # Dexie database schema, migrations, and default settings seed
├── types/           # Shared TypeScript interfaces for entities and DTOs
├── services/        # Pure TypeScript domain engines (billing, payments, whatsapp, export)
├── hooks/           # Dexie live-query hooks (useLiveQuery wrappers)
├── components/
│   ├── ui/          # Locked retro primitives (RetroCard, RetroButton, RetroBadge, BottomSheet)
│   └── features/    # Feature-specific components (MemberRow, PaymentSheet, PeriodCreator)
└── pages/           # Top-level views (CurrentBillPage, MembersPage, HistoryPage, SettingsPage)
