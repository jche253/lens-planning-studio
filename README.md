# Lens Planning Studio

A responsive, local-first IOL planning **demonstration**. Clinical Barrett and toric calculations are unavailable pending authorized integration and independent validation. Do not use the demonstration to select treatment.

## Install the standalone Barrett extension

[Download Barrett-Autofill.zip](https://github.com/jche253/lens-planning-studio/releases/latest/download/Barrett-Autofill.zip)

1. Extract the ZIP to a permanent folder. The extension includes the OCR engine and runs without Node.js.
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Click **Lens Planning - Barrett Autofill** in the browser's extensions menu to import a screenshot.

GitHub publishes the ZIP after checks pass on `main`. For updates, close the helper, extract the latest ZIP into the same folder, replace the old files, then click **Reload** on the extension.

## Build the standalone Barrett extension

Install [Node.js 24 LTS](https://nodejs.org/) with npm. Clone this repository into a permanent folder.

- **Windows** — double-click **Build Barrett.cmd** in the repository root.
- **macOS or Linux** — run `node scripts/setup-extension.mjs` from the repository root.

Setup installs the locked dependencies and packages the included OCR files. The first build needs internet access. Open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, click **Load unpacked**, and select the **extension/barrett** folder printed by setup. Click the extension icon to import a screenshot. The standalone helper works without starting the web app.

For updates, run `git pull --ff-only`, rerun setup, and click **Reload** on the extension. Reopen the helper tab. [Autofill and contribution instructions](docs/BARRETT-AUTOFILL.md)

## Run the web app

Use Node.js 22+ and pnpm 11+.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

Local OCR worker/core/language files are included in `public/ocr`; the app does not download OCR code from a third-party CDN. Regenerate them with `node scripts/prepare-assets.mjs` after dependency changes. That setup script fetches the English language data only; never provide patient data to it.

For browser acceptance checks, start the dev server, install Playwright Chromium or provide `BROWSER_CHANNEL=msedge`, then run `node scripts/browser-test.mjs`. The script generates/uses synthetic inputs and writes ignored screenshots/PDF examples. The private reference audit optionally uses `REFERENCE_INPUT_PDF`; see `.env.example`. It never writes source patient details into its audit output.

## Features

- Internal-use Barrett autofill extension for Edge/Chrome: one scenario per fresh official tab, with manual review and Calculate. See [setup](docs/BARRETT-AUTOFILL.md). No Barrett numerical engine or result import is included.

- Glass desktop/mobile UI, independently reviewed OD/OS measurements, manual entry and keyboard dictation.
- Local image OCR and PDF parsing with actual editable-form population, conservative ambiguity handling, provenance and explicit conflicts. Use camera provides webcam/phone live capture, retake and review; Phone camera opens the native mobile capture picker where supported.
- Examination date is omitted from the case form and reports. K axes, lens thickness and WTW are optional for general planning (WTW remains necessary for the separate ACIOL sizing estimate).
- Searchable lens catalog, independent primary/backup placement scenarios, source register, rule-of-9s planning approximation and ACIOL sizing estimate.
- Confirmed versioned planning snapshots; edits invalidate exports. No fabricated powers or predicted refractions.
- Modern and Barrett-style monochrome PDF/print layouts, Letter/A4 and native sharing when available.
- Passphrase-encrypted browser-local history, lock, backup and restore.

See [architecture](docs/ARCHITECTURE.md), [clinical sources](docs/CLINICAL-SOURCES.md), [validation](docs/VALIDATION.md), [reference audit](docs/reference-audit.json), and [deployment](docs/DEPLOYMENT.md).

## Release gates

The public URL is a demo. Repository privacy does not make browser code secret. No patient files, vaults, source screenshots or generated patient reports may be committed. No API key or restricted engine is embedded. Licensed Barrett access, device validation, clinical validation and security/compliance assessment remain external dependencies.

Imports automatically fill labeled patient last name, patient ID and surgeon fields when unambiguous. All remain editable; conflicting details are shown for resolution. Both eye plans are created by default, with no per-eye confirmation step.
