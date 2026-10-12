# Formula implementation status

Barrett Universal II remains the default. It has NO local numerical implementation and does not fall back to another formula. The app links to https://calc.apacrs.org/barrett_universal2105/ and copies a manually entered measurement summary without identifiers. This is a handoff, not API integration. No patient data is submitted automatically.

APACRS terms (checked 2026-10-12): https://www.apacrs.org/disclaimer.asp?info=6 identify Dr Graham Barrett as the IP owner and restrict derivative/SaaS use. No documented public API was found. Licensed integration access and validation remain prerequisites for integrated Barrett results.

## Local research formulas

`published-vergence/0.1.0` implements SRK/T (NIDEK Formula/T coefficient variant) and Holladay 1 from the NIDEK US-4000 operator manual pp157–162:
https://www.vho.be/media/f5/32/d4/1720024519/66857dc4cb013-Handleiding_US-4000_-_ENG.pdf.pdf

The formula pages were visually inspected. SRK/T uses the manual's rounded coefficients (-5.41, -68.747, -3.336) and corneal refractive increment 0.333. This is explicitly a source-specific implementation, not a claim of bitwise equivalence with all biometers. Refraction is derived algebraically from the forward power equation (the printed Formula/T inverse has a sign inconsistency). Holladay 1 uses 1/3, retinal correction 0.2 mm, corneal radius floor 7 mm and AG cap 13.5 mm. SF is entered separately; A constants are never silently interpreted as SF. Holladay 2 is not implemented.

Scope: standard K with index 1.3375; vertex 12 mm; unadjusted in-the-bag primary implantation. ACD/LT/WTW are not formula inputs. No Wang–Koch adjustment, toric computation, post-refractive formula, non-bag transfer, or pseudophakic exchange model. Source-identified pseudophakic/aphakic eyes are blocked individually. Input plausibility bounds are engineering limits, not validated clinical applicability ranges. Target power outside 0–40 D is withheld. Sample 0.5 D grids are not lens inventory or treatment recommendations.

## Verification and limits

SRK/T independently reproduces the manual p157 examples: K45, target -2, A116.5; AL21.99 ->23.87 D and AL22 ->23.84 D at published precision. Both formulas are cross-checked with a separately expressed optical vergence transfer, forward/inverse consistency, monotonic refraction, short/long-eye branches and invalid inputs. These are numerical software checks, NOT clinical validation. Holladay 1 lacks an independent device-result regression dataset. A broad external numerical dataset, constants for exact lens/biometer combinations and clinical review are still required before clinical use. The saved real-patient fixtures remain local OCR/planning tests, not formula validation evidence.


## Castrop addition

The versioned 2024 published-equation research engine is documented in [CASTROP.md](CASTROP.md). Its manual C/H/R and measurement assumptions are separate from the earlier thin-lens engines. No clinical validation or current IOLCon equivalence is claimed.
