import {validReading} from './ocr-number.js';
// Allowlisted numeric metadata only: never persist names, IDs, text or screenshots.
export function correctionExample({key,value,source}){
 if(!['al','k1','k2'].includes(key)||!validReading(key,value)||!source)return null;
 const candidates=(source.candidates||[]).filter(v=>/^\d+(?:\.\d{1,2})?$/.test(String(v))&&validReading(key,Number(v).toFixed(2))).map(String);
 const original=validReading(key,source.originalText)?source.originalText:'';
 if(original&&Number(original)===Number(value))return null;
 return {key,layout:['lenstar','compact','modern','biometric'].includes(source.layout)?source.layout:'other',original,candidates:[...new Set(candidates)],corrected:value};
}
export function addCorrection(examples,entry){
 if(!entry)return examples;
 const signature=JSON.stringify(entry);
 return [...examples.filter(e=>JSON.stringify(e)!==signature),entry].slice(-200);
}
