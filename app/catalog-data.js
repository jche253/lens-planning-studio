const sources={zeiss:'https://www.zeiss.com/meditec/en/products/iols/monofocal-iols/ct-lucia-family-us/ct-lucia-602-us-only.html',ao:'https://www.bauschsurgical.com/siteassets/pdf/akreos-ao-iol.pdf',sensar:'https://www.jnjvisionpro.com/en-us/products/sensar-iol/',clareon:'https://www.accessdata.fda.gov/cdrh_docs/pdf19/P190018C.pdf'};
const range=(min,max,step)=>Array.from({length:Math.round((max-min)/step)+1},(_,i)=>min+i*step);
export const specs={
 'LI61AO':{design:'Three-piece silicone / PMMA haptics',optic:'Aspheric',length:13,powers:[...range(0,4,1),...range(5,30,.5),...range(31,34,1)],placement:'In the capsular bag',source:'https://www.bauschsurgical.com/siteassets/pdf/BL_IOL_OVD_product_catalog_SRG0001USA22.pdf'},
 'CT LUCIA 602':{design:'Three-piece hydrophobic acrylic / PVDF haptics',optic:'Aspheric',length:13,powers:range(4,34,.5),placement:'In the capsular bag',source:sources.zeiss},
 'Akreos AO60':{design:'One-piece hydrophilic acrylic / four haptics',optic:'Aspheric biconvex',powers:[...range(0,9,1),...range(10,30,.5)],placement:'In the capsular bag',source:sources.ao},
 'Sensar AR40e':{design:'Three-piece hydrophobic acrylic / PMMA haptics',optic:'Biconvex',powers:range(6,30,.5),placement:'In the capsular bag',source:sources.sensar},
 'Sensar AR40E':{design:'Distinct uppercase E model',optic:'Biconvex meniscus',powers:range(2,5.5,.5),placement:'In the capsular bag',source:sources.sensar},
 CNA0T0:{design:'Single-piece hydrophobic acrylic',optic:'Anterior asymmetric biconvex',length:13,powers:range(6,30,.5),placement:'In the capsular bag',source:sources.clareon},
 MTA3U0:{design:'Single-piece PMMA',optic:'Convexoplano',length:12.5,powers:null,placement:'Anterior chamber IOL',source:'https://accessgudid.awsprod.nlm.nih.gov/devices/00380650701299'},
 MTA4U0:{design:'Single-piece PMMA',optic:'Convexoplano',length:13,powers:null,placement:'Anterior chamber IOL',source:'https://accessgudid.nlm.nih.gov/devices/00380652535809'},
 MTA5U0:{design:'Single-piece PMMA',optic:'Convexoplano',length:13.5,powers:null,placement:'Anterior chamber IOL',source:'https://accessgudid.awsprod.nlm.nih.gov/devices/00380652536257'}
};
export function compatibility(model,placement){const v=specs[model];if(!v)return 'Placement compatibility not verified';return v.placement===placement?'Manufacturer placement documented; clinical calculation unavailable':'Outside the documented manufacturer placement; clinician review required';}
