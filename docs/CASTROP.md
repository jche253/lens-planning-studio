# Castrop 2024 published-equation research implementation

Independent JavaScript adaptation of Hoffmann P, Langenbucher A (2024),
[The Castrop IOL Formula](https://doi.org/10.1007/978-3-031-50666-6_38),
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Changes: spherical-only browser implementation, numerical guards, explicit
choice of AL basis in the ELP regression, modeled posterior radius, and bounded
research candidate grid. No code from the IOLCon calculator is copied.

## Exact profile

- ALnew (mm) = 1.23854 + 0.95855 ALmeasured − 0.05467 LT.
- Mean anterior radius is the arithmetic mean of 337.5/K1 and 337.5/K2, in mm.
- ELP (mm) = 0.045 ALbasis + 0.761 ACD − 0.042 meanRadius + C LT + H.
- ALbasis must explicitly be selected as measured or Cooke-transformed AL.
  The chapter does not unambiguously specify this regression detail. Both are
  exposed as research interpretations, not asserted equivalent implementations.
- ALnew is always used for vergence. No additional retinal offset is applied.
- Posterior radius = 0.84 anterior radius; CCT is entered in µm, or explicitly
  modeled as 500 µm when blank. ACD must be external (epithelium to anterior lens).
- Indices: cornea 1.376, aqueous/vitreous 1.336, air 1.
- Equivalent corneal power uses the published thick-lens expression. It is
  applied at the front vertex as the chapter's stated approximation.
- Target is shifted by −R before optical propagation; predicted refraction
  receives +R after reverse propagation. Vertex distance is 12 mm.

Only uncorrected traditional optical AL, standard K (1.3375), untreated phakic
eyes and in-the-bag scenarios are supported. C/H/R are manual, formula-specific
inputs; missing values never become zero. Zero H and R must be entered explicitly.
An explicit matching-profile selection is required. ACIOLs are blocked even if
the scenario is incorrectly labeled in-the-bag. This is not a toric calculation.

## Constants and validation limits

The current IOLCon calculator (2026-07) has alternative AL and ELP methods; it is
not established as equivalent to this profile. Current registry enVista values
are display-only and never auto-populate. The chapter's MX60 values are not
transferred to MX60E, nor are its unspecified Clareon values assigned to CC60WF.
See [lens constants](LENS-CONSTANTS.md).

Tests compare an independently constructed paraxial ray-transfer matrix with
the implementation across eyes, targets, constants and AL-basis selections.
They also check invalid/missing data, unilateral failures, round trips,
PDF generation, vault persistence and UI behavior. These checks establish
internal numerical consistency, not clinical accuracy or agreement with an
author's calculator. No independently verified author-output benchmark or
postoperative clinical validation dataset is available for this exact profile.

## PEARL-DGS audit

[Public repository](https://github.com/gdebel/pearldgs_toolbox), audited commit
`ef419f30efff495918cfe0593d55b0db8a748119`, is MIT-licensed. It contains optical
functions and a training notebook, not a fitted prediction model. The notebook
requires a postoperative training dataset and an IOL geometry spreadsheet,
fits `lin_model` in memory, and uses that fitted model in `predPearl`.
Neither the fitted coefficients/model nor lens geometry assets are supplied.
The optical `calcSE` function requires predicted lens position as an input.
Consequently PEARL-DGS remains external-only. Enabling it faithfully would need
author-provided inference assets, preprocessing and lens calibration data,
plus reference cases, or a separately named and validated research model.
