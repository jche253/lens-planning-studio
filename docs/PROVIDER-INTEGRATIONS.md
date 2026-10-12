# External formula investigation — 2026-10-12

All six requested alternatives are selectable: Kane, EVO 2.0, Cooke K6, Hill-RBF 3.0, Hoffer QST and PEARL-DGS. Barrett remains default. This release provides external handoffs, not six numerical engine integrations. Links, provider-specific guidance, preview/copy/download of identifier-free measurement summaries and an ESCRS comparison link are available. Missing inputs remain explicitly missing. No data is submitted automatically and no returned powers are invented or substituted.

- K6 v2024.01 publishes a preoperative API intended for other IOL calculators: https://cookeformula.com/api/v1/k6/v2024.01/preop . The current documentation's example does not use an API key, unlike the deprecated v2021.03 API. A single synthetic example POST received HTTP 429; no repeated calls or production connection was enabled. Next steps: establish service availability/access, confirm CORS or supported server hosting, implement exact lens-family/inventory and biometer mappings, enforce additional biometry requirements, and independently validate returned data. This is the strongest identified direct-integration lead.
- Kane: https://www.iolformula.com/agreement/ . No supported public API was established.
- EVO: https://www.evoiolcalculator.com/ . Author instructions include formula-specific lens models; website describes IP restrictions. No supported public API was established.
- Hill-RBF: https://rbfcalculator.com/ . Preserve boundary warnings in any future integration; no supported public API established.
- Hoffer QST: https://hofferqst.com/ . The calculator uses Hoffer pACD, not an interchangeable A-constant or Holladay SF. No supported public API established.
- PEARL-DGS: https://iolsolver.com/ . https://github.com/gdebel/pearldgs_toolbox is an MIT research toolbox and training notebook, not an established drop-in reproduction of the current online model. No calibrated production model was verified. No code was copied into the application and no substitute model was trained.
- ESCRS: https://iolcalculator.escrs.org/about describes scraping/API integration with its providers. This does not itself supply a public API for our app. ESCRS is linked as a separate comparison workflow.

The local SRK/T and Holladay 1 implementations are unchanged. External formula status stays unavailable in calculation snapshots and PDF reports. Direct integration for the requested alternatives is still incomplete.
