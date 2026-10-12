# Validation and release status

Current formula update (2026-10-12): SRK/T and Holladay 1 now provide explicitly unvalidated local research results; Barrett remains the default external handoff. See [FORMULAS.md](FORMULAS.md) for source equations, scope and validation gaps. This supersedes older statements that all numerical engines are absent. 31 unit checks plus bilateral formula/PDF/mobile browser checks pass.

2026-10-12. **Demonstration release; no clinical calculations validated.**

Camera/optional-field update: 16 unit checks pass, including a snapshot with blank K axes, WTW and lens thickness and no examination date in PDF output. Simulated-camera browser checks pass for capture, retake, camera-track shutdown, no audio, OCR handoff, permission denial and the phone-capture file input at 360 px. Actual webcam/phone hardware has not been tested in this environment. Examination date is removed from the case form, report preview, PDFs and vault list; historical source metadata remains backward compatible.

## Passed checks

- Shared-model unit checks: explicit laterality and units; blank preservation; missing laterality; bilateral ambiguity; repeated readings; TK withholding; decimal ambiguity; manual conflicts; dictated correction; required-input validation; exact adapter payload; stale results; plausibility flags.
- Vault cryptography: encrypted round trip, wrong passphrase rejection and ciphertext tamper rejection.
- Rule-of-9s boundaries: 0, 9, 9.5, 18, 18.5, 27, 27.5 D; between-grid/negative/inventory rejection; refraction stays unavailable.
- ACIOL sizing: required-input validation, between-size options and out-of-range handling; no automatic rounding.
- Browser acceptance: local synthetic PNG upload → OCR → correct OD/OS form values → direct bilateral planning → adapter request. This tests the shared pipeline, not real biometer generalization.
- Reference input PDF: all six supplied AL/K measurements match; six optional ACD/LT/WTW values remain blank. `reference-audit.json` records expected and actual values without patient identifiers.
- Desktop and 360 px mobile visual inspection; no page-level horizontal overflow; switching eye preserves values.
- Both reference demonstration PDF exports visually inspected: Barrett-style is one page; Modern has a comparison summary followed by a detailed page. All seven recorded powers/refractions are monochrome and unclipped.
- Browser vault checks: encrypted persistence, wrong passphrase rejection, restored measurements, clear-session locking and five-minute inactivity locking. Explicit source-identity resolution and manual/OCR conflict selection passed. No external requests occurred during this tested local workflow.
- Dependency audit after PDF library updates: zero known reported vulnerabilities at audit time; not a guarantee of future safety.

## Reference numerical audit

BARRETT-AR40E-001 expected continuous powers are 17.96 D OD / 17.88 D OS. Every expected refraction is stored in the audit. **Actual values and numerical differences are null; status BLOCKED**, because no authorized Barrett provider is connected. No two-decimal agreement claim is made. The original patient-bearing PDFs remain outside version control and deployment.

The source report labels the optic Biconvex but does not identify the lens. Sensar AR40e is the user-provided association. A constant 118.7 and lens factor 1.73 are case-specific and never catalog defaults.

## Report fidelity

Preserved: surgeon/date left, patient/ID right, OD left/OS right, bilateral measurement summaries, seven rows, numerical signs/two-decimal formatting, and bold outlined 18.00 D reference match.

Intentional differences: a prominent recorded-demo label replaces a formula title that would falsely imply a fresh Barrett calculation; exact lens/placement and provenance footer are added; no organizational branding; grayscale row outline replaces blue accents; explicit missing values replace unlabeled blanks. PDF layout is an adaptation, not pixel-identical reproduction. Modern adds a separate comparison summary. Clinical numerical summaries remain unavailable; the reference demonstration shows only recorded expected values.

## Not validated or unavailable

- Authorized Barrett / Barrett Toric implementation, provider terms, clinical numerical results, postoperative predictions, and alternative clinical formulas.
- Clinical compatibility, optimized constants, full regional power catalogs and all specialized workflows. Source-backed catalog information is not clinical validation.
- Broad raw-biometer recognition, arbitrary table layouts, rotated/cropped/noisy captures, source-region highlighting and arbitrary spoken-number recognition. Ambiguities remain manual review work.
- Integrated microphone dictation (keyboard dictation is supported), source-image inclusion in reports, verified toric model catalog, clinician power selection from live outputs, and offline cold-start caching.
- Independent security/key-management review, formal accessibility conformance audit, deployment compliance assessment and clinical usability validation.

Clinical controls must remain disabled until these dependencies and required assessments are completed. Encryption and local processing do not independently establish HIPAA compliance.

Single-source update: added 2 unit checks for spatial laterality, standard K versus TK, and invalid OCR withholding. Browser replacement test covers prior identity/measurement clearing, automatic import, a replacement while OCR is in progress, supplied bilateral image values, and a scanned PDF. The user's image is held only in ignored temporary storage; run the optional fixture checks via BIOMETRY_IMAGE.

Four additional source images were tested locally (three cases, one with two independent device reports). All supported in-range bilateral measurements were checked against visually read expectations; missing values remained empty, and observed LT below the planning range was retained outside formula inputs. Both-eye lens/placement plans and PDF export were tested. One surname OCR error required a documented manual correction. Original images, patient identifiers, fixture manifests, audit data and generated reports remain in ignored local storage; they are not deployed. scripts/patient-fixtures-test.mjs accepts a local PATIENT_FIXTURES manifest without bundling patient data. No clinical lens-power calculation was performed.
