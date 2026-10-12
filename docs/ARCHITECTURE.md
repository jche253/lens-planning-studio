# Architecture and data flow

Current formula update (2026-10-12): SRK/T and Holladay 1 now provide explicitly unvalidated local research results; Barrett remains the default external handoff. See [FORMULAS.md](FORMULAS.md) for source equations, scope and validation gaps. This supersedes older statements that all numerical engines are absent. 31 unit checks plus bilateral formula/PDF/mobile browser checks pass.

Version 0.1 is a demonstration, not a clinically released calculator.

The Vite application builds to static files. There is no application API, case database, remote OCR endpoint, analytics, or cloud vault. Browser-delivered code is inspectable even though the GitHub source repository is private.

## Shared model

`app/model.js` owns versioned cases, bilateral fields, provenance, correction history, review state, scenarios, revisions and snapshots. `change` invalidates eye confirmation and previous results; `merge` returns differing existing values as conflicts. Blank values stay blank. The required input subset is AL/K1/K2; this is a demonstration input requirement, not a statement of Barrett requirements.

Extraction, manual input and interpreted text all enter this same model. Each extracted field retains original value, file/page, original text, current value and history. Region coordinates are not yet supplied by this conservative text parser. There is no claim of device-level extraction validation.

## Local processing

PNG/JPEG/pasted images → local Tesseract worker → labeled text parser → identity check → clear values populate form / conflicts await resolution → editable bilateral planning.

Webcam/phone camera capture uses an explicit user action and browser camera permission, with no microphone request. The live preview can switch cameras, capture, retake and review a still image before passing a local JPEG to the same import/OCR pipeline. Tracks stop on capture, close, hidden-page transition, navigation/rerender and session clear. Late permission results are stopped if the dialog was closed. A separate `capture="environment"` file input invokes native phone capture where supported; ordinary file uploads remain available. No video or photo is uploaded to an extraction service. Camera hardware and browser permission support vary.

Examination date is no longer shown in the case form, report preview, PDFs or vault list. Existing date metadata remains compatible with saved vaults and source-consistency checking. Snapshot creation timestamps are retained for provenance. K axes, ACD, lens thickness and WTW can be blank for general planning; provided values are still validated. The separate ACIOL sizing workflow still requires valid WTW with its method and axis.

PDF → local PDF.js text extraction and page rendering → local OCR if the text layer is insufficient → same parser and merge path. PDFs are limited to 15 pages and individual source files to 20 MB.

The parser accepts explicit OD/OS sections and explicit units. It refuses ambiguous bilateral column layout, repeated readings, missing units, decimal commas and detected nonstandard K values. The bounded Barrett input adapter uses explicit `(R)` / `(L)` field labels and documented form units. The document is always data, never code or model instructions. Scanned/rotated/noisy/device-specific sources need further validation. No language model is called.

Keyboard dictation is supported through the structured text box and ordinary inputs. The OS/browser dictation service may process speech remotely under its own settings. The app does not request microphone access or enable an integrated remote speech recognizer. Parsed dictation requires numeric values, explicit field/eye and units. Ambiguous speech requires correction.

## Calculation adapter v1

`requestSnapshot(case)` returns a deep copy containing `interfaceVersion: iol-planning/1`, revision, patient, eyes, scenarios, requested formula, provider, validation and UTC timestamp. It requires valid measurements for included eyes, with no confirmation step. `calculate(case)` returns `{request,status:'unavailable',reason}`. It never emits lens powers or refractions. The UI checks the originating revision before accepting a response. Source processing uses a session epoch so a cleared case does not receive delayed OCR results.

The future provider must establish usage rights, exact formula/version, required inputs, units, constant semantics, supported case types/placements, commercially available powers and independent numerical validation. Prior corneal refractive surgery is unsupported. Toric integration is unavailable. No formula conversions are assumed.

The recorded reference fixture is isolated from `calculate`. Its expected outputs are only used by a visibly marked layout demonstration and audit. They are never interpolation data or a production engine. Demo power selection is labeled separately from the recorded closest-target row.

## Reports

Both previews and jsPDF exports consume the same snapshot. Relevant edits mark it stale and disable export. Reports explicitly say planning only or recorded reference demonstration. Modern and Barrett-style views use bilateral layout and preserve formula dependency/provenance. No APACRS branding or affiliation is asserted. The downloaded PDF is vector black/gray text and borders. Each lens/placement group gets a page, pairing eyes where practical; long provenance wraps onto a labeled continuation page. Browser printing uses monochrome CSS. Sources are omitted from exports; optional source inclusion is not implemented.

## Vault

Only an encrypted JSON envelope is persisted under the `lens-vault` localStorage key. PBKDF2-SHA256 (600,000 iterations, random 128-bit salt) derives a nonextractable AES-GCM-256 key; each save uses a new 96-bit IV and authenticated version context. Passphrases and decrypted records remain only in memory. A 5-minute activity timer, explicit lock, and clear session remove in-memory case/preview state. Encrypted backup restore authenticates before parsing and validates schema. There is no forgotten-passphrase recovery. Browser storage deletion destroys local saved history unless backed up.

The key-management design and implementation have not received independent security review. XSS, malicious extensions, compromised devices, screenshots, unlocked memory and exported files are outside the at-rest protection. This is not a HIPAA compliance claim. Clinical deployment requires organizational, legal and security assessment.

## Static hosting controls

`public/_headers` specifies CSP, no-sniff, no-referrer and camera restricted to self and disabled microphone/geolocation for hosts that honor it. The initial Sites deployment did **not** serve those custom response headers. The HTML therefore also enforces a meta CSP (same-origin scripts/connections, no objects or base URLs) and no-referrer policy. Framing controls, no-sniff and Permissions-Policy require a hosting response-header capability before clinical release; meta CSP cannot implement those response-only protections. No patient information appears in URLs or application logs. All OCR assets are served from the same origin and case content does not travel in asset requests. Hosting infrastructure still handles ordinary IP/request metadata. Offline history can be unlocked in an already loaded page; no service worker is installed, so offline cold-start availability is not promised. Offline storage does not imply offline clinical calculation.

Label-based patient last name, ID and surgeon extraction fills empty case fields and records source provenance. IDs remain strings to retain leading zeros. Explicit surname labels and comma-separated last/first names are supported; ambiguous full-name order is withheld. Differing existing case details require a choice. New cases contain OD and OS scenarios. Direct planning does not mark legacy confirmation flags true; snapshots record the direct-planning review policy. Conflicting source values block report snapshots until resolved.

New cases default to TECNIS DIB00 for both eyes. Review lens selectors group SN60WF/CC60WF/CNA0T0 visually, with a separate exact model selection; vaults and reports retain the exact model. Expandable per-eye panels expose sourced reference A-constants and optional manual overrides. References are display-only, never auto-applied or converted to Barrett lens factors. Model changes clear manual constants and assumptions. Missing verified references (including CC60WF and MTA models) remain explicitly unavailable. enVista MX60E is included.

## Single-source import and bilateral report adapter (2026-10-12)
Each upload/paste/camera import replaces the active source file, patient details, measurements and snapshots; primary lens choices/constants are retained. If several files are dropped, the last file is used. Pages of one PDF remain part of that file, with conflicting within-file values shown for resolution. New imports begin automatically, even while older OCR runs; an epoch prevents old work from updating the new case.
The BIOMETRIC VALUES adapter requires spatial OD/OS headers and the table title. It reads each eye separately, resolves standard K cells independently of TK, and retains crop provenance. Numeric-cell OCR uses enlarged crops with bounded preprocessing; missing decimals and out-of-range values are withheld, never mathematically repaired. WTW is retried with an alternative image preprocessing pass. Borderline/manual-edit marks are surfaced. Other formats retain the conservative text parser. This is format support tested against a supplied screenshot, not device-level clinical validation.

## Additional device layouts
Spatial extraction now recognizes compact IOLMaster and Lenstar columns from paired OD/OS or right/left headings. Lenstar D/mm fields take the explicitly labeled dioptric value; the radius is not substituted. Compact standard-K labels remain separate from TK even when K1/K2 sit on the right of other measurement rows. Numeric crops retain one or two decimal places; unexpected precision is rejected. Identity is read from a separate header region. Source lens status, out-of-range observed values and warnings remain visible in review, snapshots and PDF exports. Source observations do not silently become clinical formula inputs. Test targets were manually verified from the supplied images; target signs are not inferred from OCR.
