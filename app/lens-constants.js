// Reference values only; never silently copied into a scenario's manual override.
const registry='https://admin.iolcon.org/lensesTable.php';
const entry=(values,source=registry)=>({values,source,checked:'2026-10-12'});
export const constantReferences={
 'Akreos AO60':entry([['Optical biometry A-constant (suggested)','118.5'],['Applanation A-constant (suggested)','118.0']],'https://www.bauschsurgical.com/siteassets/pdf/akreos-ao-iol.pdf'),
 'TECNIS DIB00':entry([['Optical A-constant (manufacturer starting value)','119.3'],['Contact ultrasound A-constant','118.8']],'https://jnjvisionpro.eu/sites/eu/files/public/Products/TECNIS%20Simplicity/pp2020ct5148_v2.0_tecnis_simplicity_spec_sheet_-_monofocals_synergy_synergy_t2_v7_approved.pdf'),
 'enVista MX60E':entry([['Optical biometry A-constant (suggested)','119.1'],['Applanation A-constant (suggested)','118.7']],'https://www.bauschsurgical.com/siteassets/pdf/envista-iol.pdf'),
 'SN60WF':entry([['Optical SRK/T A-constant (label reference)','119.0'],['Ultrasound SRK/T A-constant','118.7']],'https://www.info.pmda.go.jp/downfiles/md/PDF/400487/400487_21800BZY10066000_A_01_04.pdf'),
 'CNA0T0':entry([['SRK/T A-constant (manufacturer, via IOLCon)','119.1'],['Nominal A-constant (manufacturer, via IOLCon)','118.8']]),
 'CT LUCIA 602':entry([['SRK/T A-constant (manufacturer, via IOLCon)','118.4'],['Nominal A-constant (manufacturer, via IOLCon)','117.7']]),
 'MA60AC':entry([['SRK/T A-constant (ULIB, via IOLCon)','119.2'],['Nominal A-constant (manufacturer, via IOLCon)','118.8']]),
 'Sensar AR40e':entry([['SRK/T A-constant (ULIB, via IOLCon)','118.7']]),
 'Sensar AR40E':entry([['SRK/T A-constant (ULIB, via IOLCon)','118.7']])
};
export const alconModels=['SN60WF','CC60WF','CNA0T0'];
export const alconGroup='SN60WF/CC60WF/CNA0T0';
