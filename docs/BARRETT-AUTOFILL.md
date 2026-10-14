# One-click Barrett autofill (internal use)

## One-time setup

1. In Microsoft Edge open `edge://extensions` (Chrome: `chrome://extensions`). Enable Developer mode and select **Load unpacked**.
2. Select `C:\Users\Jimmy Chen\Documents\Codex\Lens_Calculator\extension\barrett` — the directory containing `manifest.json`.
3. Open the running local app at http://127.0.0.1:5180/ in that same browser and reload it. Port 5173 is also supported. The Codex in-app browser does not load this extension.

Microsoft's installation instructions: https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading

## Use

Review the source and measurements in Case workspace. Select Barrett Universal II. If ACD is supplied, set its definition under **Measurement definitions** to **Epithelium to anterior lens** only when that matches your measurement. In **Lens planning**, enter the exact lens's verified Barrett A-constant and target. Click **Autofill official Barrett · OD/OS** in that scenario.

The extension opens a fresh official tab and fills that one eye. The official form has one shared constant, so each scenario gets its own tab. The other eye's biometric fields remain blank; its default target is zero. Optional missing measurements stay blank. The provider's required Patient Name field receives `REVIEW OD` or `REVIEW OS`, not a patient identifier. Patient ID and doctor name remain blank.

Review the banner, every input, eye, exact lens, K index, and constant. **Personal Constant** is selected; the exact app lens is shown in the review banner, not inferred from the site's model list. Selecting a provider model yourself may replace your constant. Click **Calculate** yourself when satisfied. Save/print the provider's result yourself. Results are not read or imported by the extension.

The official tab contains a snapshot: later app edits, a new case, or locking the vault do not update or close the official tab. Close old tabs and click Autofill again for changed inputs. Measurements on that site are outside the app's vault.

## Supported scope and failure behavior

- Standard K with index 1.3375 or 1.332, unadjusted in-the-bag scenarios, explicit A-constant 112–125. Lens factors are not inferred or converted.
- Provider field ranges are checked before transfer. Unsupported placement, TK, ambiguous supplied ACD definition, flagged aphakic/pseudophakic eyes, and prior corneal refractive surgery history are blocked.
- Missing extension gives setup guidance. A changed form, prefilled input, website verification screen, or timeout gives an error. No automated challenge solving or terms acceptance occurs. Finish any site-required steps yourself and retry; do not assume an error means all inputs arrived.
- The entire form's expected controls are checked before any write. No Calculate click, submit, synthetic change event, result scraping, or numerical engine is implemented.

## Data and permissions

Only an explicit click in the local app starts the transfer. The bridge is restricted to top-level `http://127.0.0.1` or `http://localhost`, ports 5173/5180, root path. Chromium match patterns cannot restrict ports, so the bridge and worker additionally check them at runtime. Treat these local app origins as trusted software.

The extension requests scripting permission and access to `https://calc.apacrs.org/*`; its fill function separately restricts the path to Barrett Universal II. It does not request browsing history, clipboard, storage or debugger permissions. Values pass through local browser messages, not URL parameters. No values are deliberately persisted or logged by the extension. Filling a third-party page exposes those values to that page even before Calculate; no claim is made about provider-side behavior.

Internal use is the user's stated scope. This implementation does not establish APACRS endorsement or licensing for distribution. See https://www.apacrs.org/disclaimer.asp?info=6 . No formula is reproduced.

## Validation

The visible official form field identifiers, radio values and Personal Constant option were inspected on 13 October 2026. Unit tests cover payload allowlisting, selected scenarios, required ranges, and unsupported inputs. Browser tests cover OD/OS mapping, missing optional values, no submit/change events, prefilled-form rejection, changed-form rejection, worker request restrictions and the real extension/app flow against a synthetic form fixture. No live calculation was submitted. Clinical validation remains outstanding.

Run `node --test tests/*.test.js`, `node scripts/barrett-autofill-browser-test.mjs` (local app on port 5180, Edge installed), and `node node_modules/vite/bin/vite.js build` using Node 22+.
