import {fields} from './model.js';
// Only called after spatial OCR has identified both eye headers and this table title.
export function extractBiometricLayout(columns,source={}){
 const items=[],warnings=[];
 for(const column of columns){
  const {eye,cells,text}=column;
  for(const [key,cell]of Object.entries(cells)){
   const value=cell.value;
   if(!/^\d+\.\d+$/.test(value)||Number(value)<fields[key][2]||Number(value)>fields[key][3]){warnings.push(`${eye} ${fields[key][0]} could not be read reliably; enter manually.`);continue;}
   items.push({eye,key,value,method:'extracted',source:{...source,adapter:'Bilateral BIOMETRIC VALUES / standard K v1',region:cell.region,originalText:value,header:column.header}});
  }
  for(const [label,key]of [['K1','axis1'],['K2','axis2']]){
   const line=text.split('\n').find(l=>new RegExp('^'+label+'\\s').test(l));
   const match=line?.match(/@\s*(\d{1,3})\s*[°"']?/);
   if(match&&Number(match[1])<=180)items.push({eye,key,value:match[1],method:'extracted',source:{...source,adapter:'Bilateral standard K axis',originalLine:line,header:column.header}});
  }
  if(/\([!1lI]\)|\*/.test(text.split('\n').filter(l=>/^(AL|LT|ACD|K1|K2|WTW)\b/.test(l)).join('\n')))warnings.push(`${eye}: source marks a measurement as borderline or manually edited; review the original.`);
 }
 warnings.push('Standard K1/K2 used; adjacent TK values are kept separate.');
 return {items,warnings};
}
