# Screenshot styles

These local OCR regression examples preserve the report layout and measurement boxes. Identifying header text has been removed or replaced with example text. The images are test inputs, not treatment examples.

| Sample | Layout |
| --- | --- |
| [Barrett compact](barrett-compact.png) | Compact desktop calculator input form |
| [Barrett large](barrett-large.png) | Larger calculator input form with different field spacing |
| [Lenstar](lenstar.png) | Bilateral anterior cornea table with D/mm values |
| [IOLMaster](iolmaster.png) | Full report with header and bilateral biometric values |
| [IOLMaster compact](iolmaster-compact.png) | Cropped bilateral biometric values with adjacent K and TK |
| [IOLMaster calculation report](iolmaster-calculation.png) | Standard K and TK above lens calculation tables |
| [IOLMaster missing OD axial length](iolmaster-missing-od-al.png) | Independent bilateral biometric fields with OD axial length absent and calculation tables only under OS |
| [Lenstar radius and diopters](lenstar-radius.png) | R1/R2 rows with radius and diopters together, ACD and WTW, and multiple lens calculation tables |
| [IOLMaster shifted crop](iolmaster-shifted.png) | Offset calculation report with a faint OD K1 label |

From the repository root, run `npm run build:extension`, then `node scripts/screenshot-styles-test.mjs`. The check imports each file locally and compares axial length and standard K1/K2 for each eye. The two new layouts also check ACD, lens thickness and WTW for both eyes. No Barrett form is opened.

For local full-layout regression checks, set IOLMASTER_MISSING_AL and LENSTAR_RADIUS_REPORT to report image paths before running the script. These optional cases verify all six transferred measurements for each eye, including the missing OD axial length and the diopter portion of Lenstar R1/R2 rows.
