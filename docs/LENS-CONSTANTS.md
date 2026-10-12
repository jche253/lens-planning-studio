# Lens constant references

Checked 2026-10-12. These are reference values, not personalized constants or clinical validation. The app does not silently copy them into manual calculation inputs. Formula, measurement modality, exact lens model and implantation position matter. An A-constant is not a Holladay surgeon factor or a Castrop C/H/R triplet.

| Model | A reference | Holladay 1 SF reference | Castrop |
| --- | --- | --- | --- |
| TECNIS DIB00 | Manufacturer optical 119.3; contact ultrasound 118.8 | Manufacturer 1.96 | No exact-model triplet verified |
| CC60WF | 119.1 used with Barrett in a clinical study; not verified as SRK/T-specific | Not verified | Not verified |
| enVista MX60E | Manufacturer optical 119.1; applanation 118.7 | Manufacturer 1.85 in enhanced MX60E registry entry | Pooled family C 0.2744 / H 0.5827 / R −0.1432; version compatibility unverified |
| CT LUCIA 602 | Manufacturer SRK/T 118.4; nominal 117.7 | Manufacturer 1.46 | Not verified |
| Sensar AR40e | Optical SRK/T 118.7 | Optical 1.62 | Not verified |
| Sensar AR40E | Optical SRK/T 118.7 | Optical 1.63 | Not verified |
| LI61AO / SofPort AO | Optical 118.7; applanation 118.0 | Optical 1.62; applanation 1.22 | Not verified |
| Akreos AO60 | Optical 118.5; applanation 118.0 | Manufacturer via registry 1.51 | Not verified |
| MTA3U0 / MTA4U0 / MTA5U0 | Suggested nominal 115.3; not optical SRK/T-optimized | Not verified; catalog ACD 3.39 is not SF | Not verified |

## Provenance and distinctions

- [IOLCon printable registry](https://www.iolcon.org/printLenses.php) supplies formula-specific manufacturer/ULIB and separately optimized values. The enVista family entry explicitly includes MX60E and reports the displayed Castrop triplet from 765 outcomes. Its pooled optimized SRK/T A is 119.2538 and SF is 1.9794; these are not the separate manufacturer starting values above. The grouped entry lists manufacturer SRK/T 119.2 / SF 1.91, whereas the separate enhanced MX60E entry lists 119.1 / 1.85. Preserve that provenance rather than conflating entries.
- The same registry lists DIB00 optimized SRK/T 119.2597 / SF 1.9911 from 134 outcomes, separately from manufacturer 119.3 / 1.96. DIB00 Castrop is blank. No constants from ZCB00 or ICB00 have been substituted.
- [Bausch + Lomb catalog, page 16](https://www.bauschsurgical.com/siteassets/pdf/BL_IOL_OVD_product_catalog_SRG0001USA22.pdf) supplies LI61AO optical and applanation constants. LI61AO is a three-piece silicone lens with PMMA haptics; its constants must not be treated as placement-independent.
- [Akreos manufacturer sheet](https://www.bauschsurgical.com/siteassets/pdf/akreos-ao-iol.pdf) supplies AO60 A references. [enVista manufacturer sheet](https://www.bauschsurgical.com/siteassets/pdf/envista-iol.pdf) supplies optical/applanation A references. Additional SF references come from IOLCon, not those sheets.
- [J&J Sensar specifications](https://www.jnjvisionpro.com/en-us/products/sensar-iol/) distinguish AR40e (+6 to +30 D, 13 mm overall) from AR40E (+2 to +5.5 D, 13.5 mm overall), including different SF values. The capital/lowercase model suffix is meaningful.
- [CC60WF clinical study](https://www.tandfonline.com/doi/full/10.2147/OPTH.S491589) reports A 119.1 used with Barrett. No verified CC60WF-specific SF or Castrop triplet was found. SN60WF and CNA0T0 remain separate exact models; grouping in the selector does not authorize constant substitution.
- [Alcon-authored catalog hosted by a distributor](https://www.dwcorp.ch/wp-content/uploads/2023/01/Catalogue_Vitreoretinal_Catalogue_Surgical.pdf) lists all three MTA ACIOLs with suggested A 115.3 and ACD 3.39. The nominal constant does not establish an optical-biometry optimized SRK/T constant or enable a capsular-bag Castrop model for an anterior-chamber implant.
- CT LUCIA 602 is the three-piece model in IOLCon, with manufacturer SRK/T 118.4 and SF 1.46. These references concern capsular-bag implantation; no scleral-fixation constants have been inferred.

## Castrop version compatibility

The current IOLCon enVista triplet is stored in a separate `castropReferences` export as display-only research data with `versionCompatibility: 'unverified'`. The [authors' 2023 study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11137444/) used an older registry snapshot for MX60 (0.3669 / 0.156 / −0.1252). The 2024 author chapter *The Castrop IOL Formula* describes a new ELP regression and different optimized triplets. Do not combine constants from one regression with another based only on the Castrop name. Until compatibility is established, calculations require explicit formula-specific user input; no reference triplet is automatically applied.
