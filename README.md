<div align="center">

<img src="docs/logo.png" alt="Thermal Studio Logo" width="112" />

# Thermal Studio

**Open-source, zero-backend thermal receipt simulator, barcode label designer, and POS developer code generator.**

Design `58mm` / `80mm` receipts and millimeter-accurate warehouse SKU labels from scratch (**New Blank**) or ready-to-use presets in a **Figma-inspired light-mode studio** — then export valid **ESC/POS**, **TSPL2**, **ZPL II**, **Flutter**, **Laravel PHP**, and **React / TypeScript** code directly from your browser.

<p>
  <a href="https://faizpi.github.io/thermalstudio/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0D74CE?style=flat-square&logo=githubpages&logoColor=white" alt="Live Demo" /></a>
  <a href="https://github.com/Faizpi/thermalstudio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Faizpi/thermalstudio/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Backend-Zero--Backend-0E9F6E?style=flat-square" alt="Zero-Backend" />
  <img src="https://img.shields.io/badge/Protocols-ESC%2FPOS%20%E2%80%A2%20TSPL2%20%E2%80%A2%20ZPL%20II-0D74CE?style=flat-square" alt="Protocols" />
  <img src="https://img.shields.io/badge/Tests-Vitest%2021%2F21-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-111827?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="https://faizpi.github.io/thermalstudio/"><strong>Try Live Demo</strong></a> ·
  <a href="#why-thermal-studio">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#hardware-simulation-matrix">Hardware Matrix</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#drop-in-pos-integration">POS Integration</a>
</p>

<br />

<img src="docs/screenshots/receipt-studio.png" alt="Thermal Studio Light-Mode IDE" width="100%" />

</div>

---

## Why Thermal Studio?

Building receipts and warehouse labels usually means wasting rolls of thermal paper on trial-and-error deploys. **Thermal Studio** gives developers, POS teams, and shop owners a single browser-native workspace backed by a pure TypeScript engine (`@thermal-studio/core`):

| Feature | What It Solves |
|---|---|
| **Start From Scratch (`New Blank`)** | One-click **`New Blank`** button in the top toolbar lets you build a `58mm` receipt, `80mm` receipt, minimal POS starter, or blank sticker label with interactive quick-add buttons right on the paper. |
| **Zero-Backend & Private** | 100% client-side. Layout wrapping, 1-bit dithering, barcodes/QR, ESC/POS bytes, TSPL2/ZPL II, and code generation run locally in the browser. |
| **Hardware-Accurate Columns** | Simulates real `32/42` columns (`58mm`) and `48/64` columns (`80mm`) — including automatic half-width wrapping (`16/24` cols) when text uses `2×1` or `2×2` scaling. |
| **1-Bit Monochrome Dithering** | Upload PNG/JPG/SVG logos → instant **Floyd-Steinberg**, **Atkinson**, or **Binary Threshold** dithering with auto byte-aligned widths (`×8px` for `GS v 0`), threshold slider, and invert. |
| **Dual Mode: Receipts + Labels** | Switch seamlessly between roll receipts (`ESC/POS`) and die-cut warehouse barcode stickers (`TSPL2` / `ZPL II`) with **CSV batch import**. |
| **POS-Ready Codegen (Static + Dynamic)** | Export **parameterized functions & service classes** ready to drop into **Flutter**, **Laravel**, or **React / Node** — not just hardcoded strings. |
| **Single Source of Truth JSON** | One JSON schema drives preview, `@media print`, High-DPI PNG export, bytecode compilers, `localStorage` autosave, and compressed share links (`#doc=...`). |
| **Direct Hardware Test Print** | Stream raw `Uint8Array` payloads via **Web Serial**, **Web Bluetooth (BLE)**, **WebUSB**, or **RawBT (Android)** directly from Chromium. |

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/column-grid-escpos.png" alt="Column Grid and ESC/POS Hex Viewer" width="100%" />
      <br />
      <sub><b>Column Grid (1..32) + Annotated ESC/POS Hex</b> — Inspect exact character wrapping alongside valid binary segments (<code>INIT</code>, <code>RASTER</code>, <code>TEXT</code>, <code>ITEMS</code>, <code>CUT</code>).</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/retail-80mm-flutter.png" alt="80mm Retail Receipt and Flutter Dynamic Codegen" width="100%" />
      <br />
      <sub><b>80mm Compact POS + Dynamic Flutter Dart</b> — Large Rupiah amounts stay aligned without shifting while generating typed <code>ReceiptPayload</code> builders.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/label-batch-tspl.png" alt="Warehouse SKU Label Batch CSV Grid and TSPL2" width="100%" />
      <br />
      <sub><b>Warehouse SKU Labels + Batch CSV + TSPL2</b> — Paste or upload CSV rows to auto-generate a 2×3 sticker sheet and ready-to-send <code>TSPL2</code> / <code>ZPL II</code> scripts.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/custom-blank-builder.png" alt="New Blank Custom Receipt Canvas" width="100%" />
      <br />
      <sub><b>Build Your Own (<code>New Blank</code>)</b> — Start from an empty 58mm/80mm roll or sticker canvas with one-click block builders right inside the paper.</sub>
    </td>
  </tr>
</table>

---

## Hardware Simulation Matrix

| Parameter | 58mm Receipt | 80mm Receipt | Warehouse Label Mode |
|---|---|---|---|
| **Physical Media** | `58 mm` roll | `80 mm` roll | `50×30`, `70×40`, `100×50 mm` or custom |
| **Effective Print Area** | `48 mm` (`384 px` @203 DPI) | `72 mm` (`576 px` @203 DPI) | Exact `mm` @ `203` / `300 DPI` |
| **Font A / Font B Columns** | `32` / `42` chars | `48` / `64` chars | 2-column structured grid |
| **`2×1` / `2×2` Effective Cols** | `16` / `21` chars | `24` / `32` chars | Scalable `mm` typography |
| **Default Line Items Layout** | Two-line (safe for `Rp` jutaan) | Single-line compact table | CSV `{{column}}` binding |
| **QR / Barcode Output** | Native `GS ( k` or **Raster `GS v 0`**, `CODE128 {B`, `EAN13`, `CODE39` | Same | `CODE128`, `EAN13`, `CODE39`, `QRCODE` |
| **Command Protocol** | **ESC/POS** (`.bin` / Hex / Base64) | **ESC/POS** (`.bin` / Hex / Base64) | **TSPL2** & **ZPL II** |

---

## Built-In Presets + Start From Scratch

- **New Blank (`Buat Sendiri`)**: Empty `58mm` receipt, empty `80mm` receipt, minimal POS starter, or blank `70×40mm` sticker label.
- **Faizpi Coffee (F&B — 58mm):** Dithered logo, `2×1` header, modifiers, Service Charge `5%`, PB1 `10%`, rounding `100`, Wi-Fi block, raster e-Receipt QR, partial cut.
- **Faizpi Retail POS (80mm):** Single-line compact table, per-item & document `%` discounts, `Rp` jutaan formatting, PPN `11%`, `CODE128` invoice barcode, full cut.
- **Bank Sampah Digital (58mm):** Decimal `kg` quantities, total saldo credit, member ID metadata, verification QR code.
- **Warehouse SKU Label (70×40mm):** Pre-loaded with 6 CSV batch rows (`SKU-ARB-250` → `SKU-CUP-12OZ`), expiry date, rack/bin, `CODE128` barcode, and instant `TSPL2` / `ZPL II` compilation.

---

## Quick Start

Requires **Node.js 20+** and **pnpm 9+**.

```bash
# 1. Clone repository
git clone https://github.com/Faizpi/thermalstudio.git
cd thermalstudio

# 2. Install workspace dependencies
pnpm install

# 3. Start the Studio locally (hot reload)
pnpm dev
```

### Useful Scripts

```bash
pnpm test        # Run @thermal-studio/core unit tests (Vitest)
pnpm typecheck   # Strict TypeScript check across core & studio
pnpm build       # Build production bundles for core + studio
```

> **Live Hosted App:** [https://faizpi.github.io/thermalstudio/](https://faizpi.github.io/thermalstudio/) (auto-deployed via `.github/workflows/pages.yml`).

---

## Drop-In POS Integration

### 1. React / Next.js / Vue / Node (`@thermal-studio/core`)

See [examples/react/useThermalPrint.ts](examples/react/useThermalPrint.ts).

```ts
import { clonePresetDocument, encodeEscPos, encodeTspl } from '@thermal-studio/core';

// Compile receipt template JSON -> valid ESC/POS Uint8Array + Hex + Base64
const doc = clonePresetDocument('coffee-58');
doc.variables.invoice_no = 'INV-2026-0199';
const { bytes, hex, base64, warnings } = encodeEscPos(doc);

// Compile warehouse SKU CSV batch -> TSPL2 / ZPL II payload
const labelDoc = clonePresetDocument('warehouse-label-70x40');
const { script, labelCount } = encodeTspl(labelDoc.label);
```

### 2. Flutter (`esc_pos_utils_plus`)

Click **Code & Bytes → Flutter → Dynamic POS** inside Studio (or see [examples/flutter/receipt_example.dart](examples/flutter/receipt_example.dart)) to copy a typed `ReceiptPayload` + `buildThermalReceipt()` function ready to send via Bluetooth SPP, USB, or LAN TCP port `9100`:

```bash
flutter pub add esc_pos_utils_plus
```

### 3. Laravel / PHP (`mike42/escpos-php`)

Click **Code & Bytes → Laravel → Dynamic POS** inside Studio (or see [examples/laravel/ReceiptPrintService.php](examples/laravel/ReceiptPrintService.php)) to copy `App\Services\ThermalReceiptPrinter`:

```bash
composer require mike42/escpos-php
```

### 4. Direct Browser Printing

Open **USB / BT** in the top toolbar to send compiled `ESC/POS` or `TSPL2` bytes via:
- **Web Serial** *(Recommended — no WinUSB driver swap required on Windows)*
- **Web Bluetooth (BLE)** *(streams 100-byte MTU chunks to portable printers)*
- **WebUSB** *(direct Class 7 USB printer bulk OUT)*
- **RawBT Intent** *(`rawbt:base64,...` for Android POS tablets/phones)*

---

## Monorepo Structure

```text
thermalstudio/
├── .github/workflows/       # CI (test + typecheck + build) & GitHub Pages deploy
├── docs/                    # Brand logo & README showcase screenshots
├── packages/
│   └── core/                # @thermal-studio/core — pure TS engine (zero UI deps)
│       └── src/
│           ├── schema/      # Types, JSON validator/normalizer, {{var}} templates
│           ├── csv/         # RFC-4180 CSV parser & batch label expander
│           ├── layout/      # 32/42/48/64 col wrapper, 2x scale, CP437 sanitizer
│           ├── totals/      # Deterministic discount, service, tax, rounding math
│           ├── raster/      # Floyd-Steinberg / Atkinson / Threshold + GS v 0
│           ├── encoders/    # escpos.ts, tspl.ts, zpl.ts
│           ├── codegen/     # flutter.ts, laravel.ts, javascript.ts
│           ├── presets/     # Presets + createBlankDocument() factory
│           └── __tests__/   # 21 Vitest unit tests
├── apps/
│   └── studio/              # Vite + React 19 + Zustand + Vanilla CSS Studio IDE
└── examples/                # Runnable integration snippets (flutter, laravel, react)
```

<details>
<summary><b>Single Source of Truth JSON Schema (v1)</b></summary>

```json
{
  "version": 1,
  "id": "coffee-58",
  "name": "Faizpi Coffee & Roastery",
  "mode": "receipt",
  "paper": { "widthMm": 58, "printableWidthMm": 48, "dpi": 203, "font": "A", "columns": 32 },
  "currency": { "symbol": "Rp", "locale": "id-ID", "decimals": 0, "position": "prefix" },
  "variables": { "store_name": "FAIZPI COFFEE", "invoice_no": "INV-2026-0042" },
  "blocks": [
    { "id": "b1", "type": "logo", "enabled": true, "dither": "floyd-steinberg", "threshold": 140, "widthPx": 200, "invert": false, "align": "center" },
    { "id": "b2", "type": "text", "enabled": true, "content": "{{store_name}}", "align": "center", "bold": true, "size": "2x1" },
    { "id": "b3", "type": "items", "enabled": true, "layout": "two-line", "items": [{ "id": "i1", "name": "Kopi Susu Gula Aren", "qty": 2, "price": 24000 }] },
    { "id": "b4", "type": "totals", "enabled": true, "serviceChargeRate": 5, "taxRate": 10, "taxLabel": "PB1", "serviceBeforeTax": true, "roundingStep": 100, "paid": 150000 },
    { "id": "b5", "type": "qr", "enabled": true, "value": "https://thermalstudio.dev/r/{{invoice_no}}", "size": 4, "ecc": "M", "renderMode": "raster" },
    { "id": "b6", "type": "cut", "enabled": true, "feedLines": 3, "cutMode": "partial" }
  ]
}
```

</details>

---

## Contributing

Contributions are welcome! Ideas worth tackling next:
- More printer codepages (PC850, WPC1252, Shift-JIS)
- Additional label presets (shipping air waybill, pharmacy/expiry, asset tag)
- Companion runtime packages (`thermal_studio_dart` for pub.dev & `thermal-studio/laravel` for Packagist)

Run `pnpm test && pnpm typecheck && pnpm build` before opening a pull request.

## License

Released under the [MIT License](LICENSE). Built by [@Faizpi](https://github.com/Faizpi).
