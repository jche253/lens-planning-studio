import {readImage} from './source-reader.js';
import {extractText} from './extract.js';
import {extractBiometricLayout} from './biometric-layout.js';
import {validReading} from './ocr-number.js';
import {fields} from './model.js';

const retries=[
 {width:2400,threshold:175},
 {width:1650,threshold:225},
 {width:2150,smooth:false,threshold:150}
];

function parse(read){
 return read.columns?extractBiometricLayout(read.columns):extractText(read.text);
}

function fieldName({eye,key}){
 return eye+' '+key.toUpperCase();
}

export async function readScreenshot(file,onRetry,scan=readImage){
 const read=await scan(file);
 const parsed=parse(read);
 const pending=new Map();
 const recovered=[];
 const needsReview=[];
 const eyes=read.columns?.map(column=>column.eye)??[...new Set(parsed.items.map(item=>item.eye))];
 for(const eye of ['OD','OS']){
  if(eyes.length===1&&!eyes.includes(eye)&&!read.barrettInputs&&!new RegExp('\\b'+eye+'\\b','i').test(read.text))continue;
  const column=read.columns?.find(entry=>entry.eye===eye);
  for(const key of ['al','k1','k2']){
   const matches=item=>item.eye===eye&&item.key===key;
   if(parsed.items.some(matches))continue;
   const prior=parsed.unresolved?.find(matches)?.source.candidates||[];
   if(prior.length>1)continue;
   if(parsed.warnings.some(w=>w.startsWith(eye+' '+key+': multiple readings')))continue;
   if(key==='al'&&/^\s*AL\s*:?\s*[-\u2013\u2014]+(?:\s|$)/im.test(column?.text||''))continue;
   pending.set(fieldName({eye,key}),{eye,key,values:new Set(prior.map(Number)),votes:0});
  }
 }
 for(const [index,options] of retries.entries()){
  if(!pending.size)break;
  const targets=new Map();
  for(const {eye,key} of pending.values()){
   if(!targets.has(eye))targets.set(eye,new Set());
   targets.get(eye).add(key);
  }
  onRetry(index+1,retries.length,[...pending.keys()]);
  let next;
  try{
   next=await scan(file,{...options,targets});
  }catch{
   parsed.warnings.push('Additional OCR scan failed. Check the remaining fields manually.');
   break;
  }
  read.redactionRows.push(...next.redactionRows);
  // A flattened text pass can lose the eye boundary or mix standard K and TK.
  if((read.columns&&!next.columns)||(read.barrettInputs&&!next.barrettInputs))continue;
  const result=parse(next);
  for(const unresolved of result.unresolved||[]){
   const slot=pending.get(fieldName(unresolved));
   if(!slot)continue;
   for(const candidate of unresolved.source.candidates)slot.values.add(Number(candidate));
  }
  for(const item of result.items){
   const name=fieldName(item),slot=pending.get(name);
   if(!slot||!validReading(item.key,item.value))continue;
   if(!next.columns&&item.key!=='al'&&/total keratometry|\bTK[12]?\b|posterior cornea/i.test(read.text))continue;
   if(result.items.filter(entry=>fieldName(entry)===name).length!==1)continue;
   slot.values.add(Number(item.value));
   slot.votes++;
   if(slot.values.size!==1){
    needsReview.push(name);
    pending.delete(name);
    continue;
   }
   if(slot.votes<2)continue;
   parsed.items.push(item);
   recovered.push(name);
   pending.delete(name);
   const prefix=item.eye+' '+fields[item.key][0]+' could not be read reliably';
   parsed.warnings=parsed.warnings.filter(warning=>!warning.startsWith(prefix));
   if(parsed.unresolved)parsed.unresolved=parsed.unresolved.filter(entry=>fieldName(entry)!==name);
  }
 }
 if(recovered.length)parsed.warnings=parsed.warnings.filter(w=>!w.startsWith('No unambiguous, explicitly labeled'));
 needsReview.push(...pending.keys());
 if(needsReview.length)parsed.warnings.push('Verify or enter manually if available: '+needsReview.join(', ')+'.');
 return {read,parsed,recovered};
}
