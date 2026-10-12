# Clinical source register and release limits

Reviewed 2026-10-12. This is an evidence register, not clinical validation. Regional product availability and current labeling must be checked before release. No source below establishes authorization to embed Barrett software.

## Barrett dependency

The [APACRS Universal II V1.05 calculator](https://calc.apacrs.org/barrett_universal2105/) is a public interactive calculator. Its visible form accepts **lens factor OR A constant**, not interchangeable unlabeled numbers. The reviewed page does not provide a production API contract or a grant to automate, redistribute, or embed the formula. An authorized provider agreement, documented input/constant semantics, version identification, supported case types, and independent numerical validation are still required. Do not scrape the calculator, reverse engineer it, or substitute another formula under the Barrett name. Numerical validation remains **blocked**, including BARRETT-AR40E-001. The user-provided audit constants are case-specific and must not become catalog defaults.

The public form shows AL 12–38 mm, K 30–60 D, optical ACD 0–6 mm, target −10 to +10 D, optional LT 2–8 mm and WTW 8–14 mm. These are calculator UI bounds, **not physiological normality or validated clinical eligibility ranges**. Retain missing values as missing; do not turn a missing ACD into zero.

## Verified catalog facts

Unverified fields must remain null/unavailable. No Barrett-specific default constant was verified for any listed model in this review.

| Exact model | Verified specifications | Source and placement scope |
|---|---|---|
| ZEISS CT LUCIA 602 | Three-piece hydrophobic acrylic, PVDF haptics, monofocal aspheric; 6 mm optic / 13 mm overall; +4 to +34 D in 0.5 D increments. Company-labeled A constant 117.7, ACD constant 4.8; these are not established Barrett defaults. | [ZEISS US product page](https://www.zeiss.com/meditec/en/products/iols/monofocal-iols/ct-lucia-family-us/ct-lucia-602-us-only.html). Manufacturer states capsular-bag implantation. |
| Bausch + Lomb Akreos AO60 | One-piece hydrophilic acrylic, aspheric biconvex, four haptics. Powers 0–9 D at 1 D intervals, then 10–30 D at 0.5 D intervals. Overall 11 mm at 0–15 D; 10.7 mm at 15.5–22 D; 10.5 mm at 22.5–30 D. | [US manufacturer brochure, AKR.0001.USA.22](https://www.bauschsurgical.com/siteassets/pdf/akreos-ao-iol.pdf). Capsular bag; explicitly insufficient clinical data for sulcus safety/efficacy. |
| J&J SENSAR AR40e | Lowercase **e**; +6 to +30 D in 0.5 D steps; biconvex, 6 mm optic; three-piece hydrophobic acrylic with PMMA haptics. | [J&J US Sensar specifications](https://www.jnjvisionpro.com/en-us/products/sensar-iol/). Intended placement: capsular bag. |
| J&J SENSAR AR40E | Uppercase **E**; distinct from AR40e: +2 to +5.5 D in 0.5 D steps, biconvex meniscus. | Same J&J source. Do not make AR40E a silently normalized alias for AR40e. Search may return both with an explicit choice. |
| Alcon CNA0T0 | Clareon with AutonoMe; anterior asymmetric biconvex, single-piece hydrophobic acrylic; 6 mm optic, 13 mm overall; +6 to +30 D in 0.5 D increments in cited US labeling. | [FDA-hosted manufacturer physician labeling, Rev 0120](https://www.accessdata.fda.gov/cdrh_docs/pdf19/P190018C.pdf), Table 1. Capsular-bag delivery. Zeroes in CNA0T0 are digits. |
| J&J TECNIS Eyhance DIB00 | Exact identifier established as Eyhance with TECNIS Simplicity; +5 to +34 D in 0.5 D increments in manufacturer brochure. | [J&J brochure on Vietnam regulator site, 2025PP11125](https://vimda.moh.gov.vn/documents/10182/71616294/2025PP11125%20TECNIS%20Simplicity%20-%20all%20IOLs%202025%20VN_1754277280162.pdf?fileId=71616297&version=1.0). Regional source; US constant/placement verification still needed before clinical enablement. |
| Alcon MA60AC and SN60WF | Exact identifiers confirmed as posterior-chamber models. Full current manufacturer power inventory and formula-specific constants were not verified in this bounded review. | [Alcon October 2022 HCPCS model list](https://professional.myalcon.com/sites/g/files/rbvwei1041/files/2022-10/HCPCS%20coding%20sheet_with%20Clareon_October%202022_0.pdf). Do not infer availability or placement compatibility from the billing category. |
| Alcon MTA3U0 | 12.5 mm overall, 5.5 mm convexoplano optic; single-piece PMMA anterior-chamber lens, 0.5 mm vaulted haptics. | [Manufacturer-submitted AccessGUDID entry](https://accessgudid.awsprod.nlm.nih.gov/devices/00380650701299). |
| Alcon MTA4U0 | 13.0 mm overall; same verified optic/material/haptic descriptors as above. | [Manufacturer-submitted AccessGUDID entry](https://accessgudid.nlm.nih.gov/devices/00380652535809). |
| Alcon MTA5U0 | 13.5 mm overall; same verified optic/material/haptic descriptors as above. | [Manufacturer-submitted AccessGUDID entry](https://accessgudid.awsprod.nlm.nih.gov/devices/00380652536257). |

MTA family power ranges/increments and formula-specific constants remain unverified here. Historical reseller copies show different ranges; do not promote these into clinical defaults. Model suffix U0 contains digit zero. These three models remain separate entries.

AO60 has a manufacturer optical SRK/T A constant of 118.5 and ultrasound A constant of 118.0 on the [Bausch + Lomb European product page](https://www.bauschsurgical.eu/products/cataract/monofocal-intraocular-lenses/akreosr-ao-preloaded-akreosr-ao/). They may be stored with their explicit formula/biometry provenance, but must not be automatically converted to Barrett lens factor or used for scleral fixation.

## Rule of 9s: approximation, not a formula

Primary teaching source: [Uday Devgan, Cataract Coach, 20 November 2021](https://cataractcoach.com/2021/11/20/1293-compilation-video-sulcus-iol/); the linked [original table image](https://i0.wp.com/cataractcoach.com/wp-content/uploads/2018/06/rule-of-9s-sulcus-iol.png) is reproduced in the [2022 Davis lecture](https://www.tablerockregionalroundup.org/assets/docs/2022/Handouts/Davis%20-%20Yamane%20lecture.pdf).

| In-the-bag baseline IOL power | Change for sulcus without optic capture |
|---|---|
| 0 to 9.0 D | 0 D |
| 9.5 to 18.0 D | −0.5 D |
| 18.5 to 27.0 D | −1.0 D |
| 27.5 D and above | −1.5 D |

Implementation policy: baseline means the **same selected lens model's** in-the-bag power, using its proper constant. Restrict this table to nonnegative baseline powers on a 0.5 D grid; reject negative, nonfinite, and between-grid values instead of inventing interpolation across gaps. Bound the upper range by the verified model inventory. Apply the adjustment, then require that the adjusted power exists in that inventory; otherwise show unavailable and require clinician selection. Do not silently round or copy the original baseline predicted refraction to the adjusted lens. Because no clinical engine is integrated, this remains an independently testable planning approximation and cannot produce a verified postoperative prediction.

The same author distinguishes anterior capsulorrhexis optic capture with sulcus haptics: use of in-the-bag power is a separately documented approach. Do not automatically run the no-capture adjustment. Preserve exact capture geometry and the planning assumption.

## ACIOL physical sizing

[Carter and Oetting, University of Iowa, 6 July 2016](https://www.eyerounds.org/tutorials/AC-IOL-Placement.htm) describes measuring limbal WTW on the intended placement axis and adding 1 mm. Its power discussion says the ACIOL constant already accounts for the anterior position: do not add a second generic reduction.

Application policy: require confirmed WTW, explicit eye, mm units, source/method and measurement axis; compute WTW + 1.0 mm. Show 12.5/MTA3U0, 13.0/MTA4U0 and 13.5/MTA5U0 alongside the estimate. At exact sizes still require clinician model confirmation; between sizes show both bounding models without automatic selection; outside 12.5–13.5 mm mark outside this catalog. Physical sizing does not authorize optical calculation or prove anatomical suitability. Capture ACD separately; the cited tutorial flags shallow chamber, endothelial disease, angle damage and inadequate iris tissue without supplying a universal numeric ACD cutoff.

## Yamane and release gates

CT LUCIA 602 Yamane use is distinct from the manufacturer's capsular-bag indication. The requested unadjusted in-the-bag starting setting is a **user-selected planning assumption**, not proven equivalence. Do not reuse bag constants as verified Yamane constants. A [2025 primary case series](https://pmc.ncbi.nlm.nih.gov/articles/PMC11757069/) documents severe tilt after Yamane and supports keeping technique-specific assessment explicit. No toric model or formula integration is enabled by this register.

Before clinical release: obtain authorized versioned engine access; confirm current regional lens inventory and constants; validate extraction across representative devices; audit calculations at the supplied precision; have clinicians review placement policies, boundaries, and sizing; independently assess security and intended-use requirements. Source-backed specifications alone are not clinical validation.

## Lens constant references (2026-10-12)
Reference values, method labels and source URLs are maintained in app/lens-constants.js. Manufacturer J&J TECNIS Simplicity specification sheet supplies DIB00 optical/contact-ultrasound starting constants; Bausch + Lomb brochures supply MX60E and AO60 optical/applanation values. The Japanese PMDA SN60WF label supplies method-specific SRK/T values. IOLCon manufacturer/ULIB columns supply the remaining displayed references, explicitly labeled by origin. No cross-model equivalence, personalized optimization or Barrett conversion is inferred. CC60WF and MTA reference constants have not been verified and are not populated.
