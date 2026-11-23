import {fields} from './model.js';
// Only called after spatial OCR has identified both eye headers and this table title.
export function extractBiometricLayout(columns,source={}){
 const items=[],warnings=[],observations=[],unresolved=[];
 for(const column of columns){
  const {eye,cells,text}=column;
  const status=text.match(/\bLS\s*:?\s*(Pseudophakic|Phakic|Aphakic)\b/i)?.[1];
  if(status)observations.push({eye,label:'Source lens status',value:status});
  for(const [key,cell]of Object.entries(cells)){
   const value=cell.value;
   const provenance={...source,adapter:'Bilateral '+(column.layout||'biometric'),layout:column.layout||'biometric',region:cell.region,candidates:cell.candidates||[],agreement:cell.agreement,originalText:value,header:column.header};
   if(!/^\d+\.\d{1,2}$/.test(value)){unresolved.push({eye,key,source:provenance});warnings.push(`${eye} ${fields[key][0]} could not be read reliably; enter manually.`);continue;}
   if(Number(value)<fields[key][2]||Number(value)>fields[key][3]){observations.push({eye,label:fields[key][0],value:`${value} ${fields[key][1]} — outside planning input range; not applied`});warnings.push(`${eye} ${fields[key][0]} ${value} ${fields[key][1]} is outside the planning input range; retained in source observations.`);continue;}
   items.push({eye,key,value,method:'extracted',source:provenance});
  }
  for(const [label,key]of [['K1','axis1'],['K2','axis2']]){
   const line=cells[label.toLowerCase()]?.originalLine||text.split('\n').find(l=>new RegExp('^'+label+'\\s').test(l));
   const match=line?.match(/@\s*(\d{1,3})\s*[°"']?/);
   if(match&&Number(match[1])<=180)items.push({eye,key,value:match[1],method:'extracted',source:{...source,adapter:'Bilateral standard K axis',originalLine:line,header:column.header}});
  }
  if(column.layout!=='lenstar' && /\([!1lI]\)|\*/.test(text.split('\n').filter(l=>/^(AL|LT|ACD|K1|K2|WTW)\b/.test(l)).join('\n'))){warnings.push(`${eye}: source marks a measurement as borderline or manually edited; review the original.`);observations.push({eye,label:'Source quality flag',value:'Measurement marked borderline or manually edited; review the original source.'});}
 }
 warnings.push('Standard K1/K2 used; adjacent TK values are kept separate.');
 return {items,warnings,observations,unresolved};
}
