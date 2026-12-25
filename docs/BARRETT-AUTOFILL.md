# One-click Barrett autofill (internal use)

## One-time setup

1. [Download Barrett-Autofill.zip](https://github.com/jche253/lens-planning-studio/releases/latest/download/Barrett-Autofill.zip) and extract it to a permanent folder. Developers can also [build from a clone](../README.md#build-the-standalone-barrett-extension).
2. Open `edge://extensions` or `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the extracted folder containing `manifest.json`.
3. Click the extension icon for standalone screenshot import. To use the web app as well, open the running app at http://127.0.0.1:5180/ in the same browser and reload it. Port 5173 is also supported.

Microsoft's installation instructions: https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading

## Use

Review the source and measurements in Case workspace. Select Barrett Universal II. If ACD is supplied, set its definition under **Measurement definitions** to **Epithelium to anterior lens** only when that matches your measurement. In **Lens planning**, enter the exact lens's verified Barrett A-constant and target. Click **Autofill official Barrett · OD/OS** in that scenario.

The extension opens a fresh official tab and fills that one eye. The official form has one shared constant, so each scenario gets its own tab. The other eye's biometric fields remain blank; its default target is zero. Optional missing measurements stay blank. Patient Name, Patient ID and doctor name remain blank. If the provider requires a name to calculate, enter it on the official form.

Review every input, eye, exact lens, K index, and constant. **Personal Constant** is selected; the exact app lens is shown in the importer, not inferred from the site's model list. Selecting a provider model yourself may replace your constant. Click **Calculate** yourself when satisfied. Save/print the provider's result yourself. Results are not read or imported by the extension.

The official tab contains a snapshot: later app edits, a new case, or locking the vault do not update or close the official tab. Close old tabs and click Autofill again for changed inputs. Measurements on that site are outside the app's vault.

## Supported scope and failure behavior

- Standard K with index 1.3375 or 1.332, unadjusted in-the-bag scenarios, explicit A-constant 112–125. Lens factors are not inferred or converted.
- Provider field ranges are checked before transfer. Unsupported placement, TK and ambiguous supplied ACD definition are blocked. Refractive history does not gate Barrett input transfer.
- Missing extension gives setup guidance. A changed form, prefilled input, website verification screen, or timeout gives an error. No automated challenge solving or terms acceptance occurs. Finish any site-required steps yourself and retry; do not assume an error means all inputs arrived.
- The entire form's expected controls are checked before any write. No Calculate click, submit, synthetic change event, result scraping, or numerical engine is implemented.

## Data and permissions

Only an explicit click in the local app starts the transfer. The bridge is restricted to top-level `http://127.0.0.1` or `http://localhost`, ports 5173/5180, root path. Chromium match patterns cannot restrict ports, so the bridge and worker additionally check them at runtime. Treat these local app origins as trusted software.

The extension requests scripting permission and access to `https://calc.apacrs.org/*`; its fill function separately restricts the path to Barrett Universal II. It does not request browsing history, clipboard, storage or debugger permissions. Values pass through local browser messages, not URL parameters. No values are deliberately persisted or logged by the extension. Filling a third-party page exposes those values to that page even before Calculate; no claim is made about provider-side behavior.

Internal use is the user's stated scope. This implementation does not establish APACRS endorsement or licensing for distribution. See https://www.apacrs.org/disclaimer.asp?info=6 . No formula is reproduced.

## Validation

The visible official form field identifiers, radio values and Personal Constant option were inspected on 13 October 2026. Unit tests cover payload allowlisting, selected scenarios, required ranges, and unsupported inputs. Browser tests cover OD/OS mapping, missing optional values, no submit/change events, prefilled-form rejection, changed-form rejection, worker request restrictions and the real extension/app flow against a synthetic form fixture. No live calculation was submitted. Clinical validation remains outstanding.

Run `node --test tests/*.test.js`, `node scripts/barrett-autofill-browser-test.mjs` (local app on port 5180, Edge installed), and `node node_modules/vite/bin/vite.js build` using Node 22+.


## Review screen: OD, OS and OU (extension 0.2.0)
After an update, reload Lens Planning — Barrett Autofill at `chrome://extensions` and refresh the local app. The Review screen provides OD, OS and OU buttons. OU fills both primary eye scenarios in one fresh official form; both eyes must use the same exact lens, A-constant and K index because the provider shares these settings. Otherwise use separate OD and OS buttons.

When the manual constant is empty, autofill uses the exact-model stored optical reference displayed beside the lens. A manual override takes precedence. Models without a suitable stored optical reference still require a constant. This is a starting reference, not a personalized constant. Confirm its suitability and the ACD definition. The helper does not click Calculate or import results.


## Automatic calculation (extension 0.3.0)
The app action now explicitly requests fill, Calculate and Universal Formula. Reload the extension and refresh the app after saving any unsaved case. The extension verifies all transferred fields, clicks Calculate once, waits for the provider's View Formula state, then opens Universal Formula. It does not retry calculation or import results. On timeout, inspect the official tab for validation errors. The lower-level fill-only mode remains available for tests.


## Standalone screenshot importer (extension 0.4.0)
No Lens app or local server is required. Build the packaged importer with `npm run build:extension` (Node 22+; run `npm run assets` first if local OCR assets are missing). Reload the existing unpacked extension from `extension/barrett` in Chrome's Extensions page. No additional host or clipboard permission is requested.

Click the extension toolbar icon to open its import tab. Choose a PNG/JPEG/WebP screenshot, drop it onto the import area, or paste it with Ctrl+V. Compare the editable fields with the image, select exact lenses and constants. Choose **Prefill Barrett - OD**, **OS** or **OU**. This standalone workflow leaves Calculate untouched. OU shares a lens, constant and K index; use separate eyes when they differ.

OCR code and language data are packaged locally. Screenshots and case fields stay in tab memory, and Clear case removes them. Physician name, patient last name and ID are extracted locally when clearly labeled, or can be entered manually. They transfer only when the standalone importer's Include checkbox is selected; it resets on each new image. Compare additional lenses opens a separate named tab per lens with its own constant and the same selected eye(s). Extracted lens status is a review note and does not block transfer. Refractive-surgery indicators retain the existing validation restrictions. You can prefill directly after editing. Closing the tab discards the case; there is no vault or automatic result import in this window.

Rebuild after changing importer code or shared OCR modules. Generated `ui/` and `ocr/` folders are excluded from Git but must exist in the installed folder. Verify with `node scripts/standalone-extension-test.mjs`, which uses synthetic image OCR and a simulated provider form, not live clinical calculation.


## Screenshot helper case workflow

Version 0.7.0 shows its build date. Use Add / replace screenshot for another image from the current patient. Existing entries, selected lenses, targets and identification details are retained. Blank measurements are populated and conflicting readings appear beside the current value with a Use action. New case clears the current inputs, source images and transfer history.

Additional lens and target calculations stay in the current case. Successful transfers appear under Opened calculations. Retrying a partial batch sends only the remaining requests. Editing inputs discards a pending retry snapshot. Clicking a closed calculation removes its history entry so it can be opened again.

Per-eye readiness links focus missing or invalid measurements. View source opens the original image crop where coordinates are available and the full source otherwise. Differing numeric OCR readings are displayed beside the field. Screenshots and case history remain in memory for the helper tab.

GitHub checks build the extension and run screenshot and workflow browser tests using Playwright Chromium.


### Recognition and manual correction examples (0.8.0)

Version 0.13.0 automatically checks each screenshot for missing axial length, K1 and K2. After the initial cell reads, the helper tries up to three additional scans at different scales and contrast settings. The status shows the remaining fields and retry count. Two matching rescans of the same labeled field and eye are required for recovery. Conflicting readings and explicitly absent axial lengths stay blank for manual review. On modern IOLMaster K rows where OCR merges the D unit with the number, the helper also checks a tighter crop for two matching decimal readings. Always compare populated values with the original.

Under Recognition improvements, enable Save manual AL/K corrections locally to retain up to 200 deduplicated numeric examples when a field edit is committed. This is off by default. Only the field, report type, previous numeric reading, numeric alternatives and edited value are stored in this browser profile. Names, identifiers, report text and screenshots are excluded. Export examples for developer analysis and regression tests, or Delete examples to remove them. This local correction history is excluded from uploads. This collects feedback for tested OCR improvements; it does not retrain the OCR model or substitute old measurements into new cases. Exported numeric examples alone cannot reconstruct an unreadable image.

Regression checks include the saved report styles and generated 90%-resolution Lenstar/IOLMaster variants. Reduced-resolution tests permit missing readings but reject incorrect populated AL/K values.


### Direct Google Drive contributions (0.14.1)

Reload `extension/barrett` in Chrome, close old helper tabs, and reopen the helper. Enable measurement crop contributions is checked by default near the import control. Uncheck it at any time to opt out on this browser profile. When you first connect, Chrome requests optional Google connection access and the backend assigns a random contributor ID. For a manual invitation, enter the access code under Recognition improvements > Contribute measurement crops before connecting. The code and preference are stored in this extension's local browser-profile storage; they are not synced or bundled with the extension. For an expired code, turn contributions off and enroll again.

To share manually, uncheck automatic sharing. After importing a screenshot, click Contribute measurement crop beneath the source image. Drag a rectangle (or enter pixel coordinates), inspect the exact PNG preview, adjust optional reference AL/K values, and click Send reviewed crop. This sends directly to the owner's private collection; no separate portal or file selection is needed. Only numeric reference values associated with the current source image are prefilled; values retained from previous source images are omitted. Clear references outside the chosen crop. No identity fields, OCR text, source filename, full screenshot or local correction history are attached. Starting with 0.12.0, the helper blacks out rows containing recognizable identity labels, numeric dates, emails and phone patterns on the local contribution copy. For recognized biometer layouts it also covers the header above the eye headings, and for a recognized Barrett form it covers the identity input row. Review the exact crop for missed identifiers, including barcodes, unlabeled text and values on a separate row.

**Automatically send AL, K1 and K2 crops on import** is checked by default. Uncheck it at any time to opt out and keep manual sharing available. Existing opt-outs are preserved. Before the first automatic upload, confirm once that you will only use synthetic or already de-identified images and grant Chrome permission to connect. Choosing to opt out, pressing Escape or declining permission keeps the import local and turns automatic sharing off. Turn it off before using identifiable reports. OCR can miss identifiers.

Starting with the confirmed import, on each file selection, drop or paste, the helper checks individual measurement boxes from recognized IOLMaster, Lenstar and Barrett layouts. It excludes uncertain readings, masked rows and boxes with unexpected shapes, then rereads isolated digits locally. It sends one PNG containing eligible digit crops on a blank grid, the report type and corresponding OCR values. Automatic grids are marked “Automatic OCR samples”. These values are machine readings and may contain errors. The helper skips the upload when no box qualifies. Later edits and the saved correction history stay local. Uploads do not retrain the extension.

Look below the source image for a receipt, a skipped-import message or an upload error. Automatic uploads use the existing quota of 10 per contributor and 50 overall per day. If permission is missing, re-enable automatic sharing. For an expired token, disconnect contributions before reconnecting. You can still send a reviewed crop manually.

Turning contributions off removes the saved code and optional Google permissions and updates other open helper tabs. Previously uploaded examples remain with the owner; an already submitted upload cannot be recalled by toggling opt-out. Unsent crops are held only in the open tab and discarded on close/new case/source change. Manual retries retain the same request ID, preventing duplicate receipts. Automatic uploads make one attempt per eligible import. Crops and requests are never saved to a background upload queue.

The Apps Script deployment accepts direct POST uploads with the same private-invite, attestation, numeric allowlist, storage-limit, quota and private-folder checks as the separate portal. No token is bundled in code. Owner administration and invite issuance are documented in `backend/google-drive/README.md`. This personal-account collection is for synthetic or verified de-identified examples only, not patient-identifiable reports.

Verification: synthetic extension browser tests cover denied permission, the default-on preference, opt-out persistence, cross-tab opt-out, crop-only request contents, explicit send and retry deduplication. The live version-2 POST endpoint was checked with an invalid token and no image, returning the expected rejection. A fresh valid-token upload through the extension has not been performed; the prior owner-run storage smoke test verified image and measurement readback. Optional host permissions follow https://developer.chrome.com/docs/extensions/develop/concepts/network-requests and the response redirect follows https://developers.google.com/apps-script/guides/content.
