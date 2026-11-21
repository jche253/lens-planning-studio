import {autoAciol,lengths} from './placement.js';
// Reference values only; never silently copied into a scenario's manual override.
const registry='https://admin.iolcon.org/lensesTable.php';
const entry=(values,source=registry)=>({values,source,checked:'2026-10-12'});
const mtaReference={
 values:[['Alcon suggested nominal A-constant','115.3'],['Catalog ACD constant (not Holladay surgeon factor)','3.39']],
 source:'https://www.wemed1.com/downloads/dl/file/id/4627/product/3245/specs_for_op_a_infiniti_h2.pdf',checked:'2026-11-14'
};
export const constantReferences={
 'Akreos AO60':entry([['Optical biometry A-constant (suggested)','118.5'],['Applanation A-constant (suggested)','118.0']],'https://www.bauschsurgical.com/siteassets/pdf/akreos-ao-iol.pdf'),
 'TECNIS DIB00':entry([['Optical A-constant (manufacturer starting value)','119.3'],['Contact ultrasound A-constant','118.8']],'https://jnjvisionpro.eu/sites/eu/files/public/Products/TECNIS%20Simplicity/pp2020ct5148_v2.0_tecnis_simplicity_spec_sheet_-_monofocals_synergy_synergy_t2_v7_approved.pdf'),
 'enVista MX60E':entry([['Optical biometry A-constant (suggested)','119.1'],['Applanation A-constant (suggested)','118.7']],'https://www.bauschsurgical.com/siteassets/pdf/envista-iol.pdf'),
 'SN60WF':entry([['Optical SRK/T A-constant (label reference)','119.0'],['Ultrasound SRK/T A-constant','118.7']],'https://www.info.pmda.go.jp/downfiles/md/PDF/400487/400487_21800BZY10066000_A_01_04.pdf'),
 'CNA0T0':entry([['SRK/T A-constant (manufacturer, via IOLCon)','119.1'],['Nominal A-constant (manufacturer, via IOLCon)','118.8']]),
 'CT LUCIA 602':entry([['SRK/T A-constant (manufacturer, via IOLCon)','118.4'],['Nominal A-constant (manufacturer, via IOLCon)','117.7'],['Holladay 1 surgeon factor (manufacturer, via IOLCon)','1.46']]),
 'MA60AC':entry([['SRK/T A-constant (ULIB, via IOLCon)','119.2'],['Nominal A-constant (manufacturer, via IOLCon)','118.8']]),
 'Sensar AR40e':entry([['Optical SRK/T A-constant (ULIB, manufacturer reference)','118.7'],['Optical Holladay 1 surgeon factor','1.62']],'https://www.jnjvisionpro.com/en-us/products/sensar-iol/'),
 'Sensar AR40E':entry([['Optical SRK/T A-constant (ULIB, manufacturer reference)','118.7'],['Optical Holladay 1 surgeon factor','1.63']],'https://www.jnjvisionpro.com/en-us/products/sensar-iol/'),
 'LI61AO':entry([['Optical biometry A-constant (manufacturer suggested)','118.7'],['Optical Holladay 1 surgeon factor','1.62'],['Applanation A-constant (manufacturer suggested)','118.0'],['Applanation surgeon factor','1.22']],'https://www.bauschsurgical.com/siteassets/pdf/BL_IOL_OVD_product_catalog_SRG0001USA22.pdf'),
 'CC60WF':entry([['A-constant used in published Barrett clinical study (not verified SRK/T)','119.1']],'https://www.tandfonline.com/doi/full/10.2147/OPTH.S491589'),
 ...Object.fromEntries([autoAciol,...lengths.map(l=>l.model)].map(model=>[model,mtaReference]))
};
// Additional registry references retain their own source instead of attributing
// a registry-derived value to the manufacturer document used above.
for(const [model,sf] of [['Akreos AO60','1.51'],['TECNIS DIB00','1.96'],['enVista MX60E','1.85']]){
 constantReferences[model].values.push(['Holladay 1 surgeon factor (manufacturer, via IOLCon)',sf]);
 constantReferences[model].additionalSources=['https://www.iolcon.org/printLenses.php'];
}
// Display-only research references. Compatibility with the implemented Castrop
// version has not been established; these must never silently populate inputs.
export const castropReferences={
 'enVista MX60E':{
  C:0.2744,H:0.5827,R:-0.1432,
  source:'https://www.iolcon.org/printLenses.php',checked:'2026-10-12',
  sourceModel:'enVista: MX60 MX60E MX60PL MX60PLC EE EPE EC20E EC24E',
  results:765,versionCompatibility:'unverified',
  note:'Pooled enVista-family registry constants, explicitly including MX60E. Castrop version compatibility is unverified; reference only, no automatic use.'
 }
};
export const alconModels=['SN60WF','CC60WF','CNA0T0'];
export const alconGroup='SN60WF/CC60WF/CNA0T0';

// A displayed starting reference is selectable, never silently treated as a
// personalized Barrett constant. Exclude nominal-only and study-only entries.
export function opticalConstantReference(model){
 const ref=constantReferences[model];
 const value=ref?.values.find(([label])=>/optical|SRK\/T/i.test(label)&&/A-constant/i.test(label)&&!/ultrasound|nominal|not verified/i.test(label));
 return value?{value:value[1],label:value[0],source:ref.source,checked:ref.checked}:null;
}

export function barrettConstantReference(model){
 if(constantReferences[model]===mtaReference){
  const [label,value]=mtaReference.values[0];
  return {label,value,source:mtaReference.source,checked:mtaReference.checked};
 }
 return opticalConstantReference(model);
}
