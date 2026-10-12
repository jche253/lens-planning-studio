import {fields} from './model.js';
import {extractIdentity} from './identity.js';
const aliases={al:'(?:axial\\s+length|AL|AXL)',k1:'K1',k2:'K2',axis1:'(?:K1\\s+axis|axis\\s*1)',axis2:'(?:K2\\s+axis|axis\\s*2)',acd:'(?:optical\\s+ACD|ACD|anterior\\s+chamber\\s+depth)',lt:'(?:lens\\s+thickness|LT)',wtw:'(?:white[ -]to[ -]white|WTW)'};
export function extractText(text,source={}){
 text=text.replace(/\uFFFD/g,' ');
 const result={classification:/IOL\s*Power|predicted\s*refraction/i.test(text)?'Calculation-results screen':/calculator|lens factor|A constant/i.test(text)?'Calculator input screen':/biometry|keratometry|axial length|\bAL\b/i.test(text)?'Raw biometry/device report':'Unsupported or unclear image',items:[],warnings:[],identity:{}};
 const person=extractIdentity(text,source);result.identity=person.identity;result.identityProvenance=person.provenance;result.warnings.push(...person.warnings);
 if(/poor|warning|unreliable|low quality|error|multiple readings|average/i.test(text))result.warnings.push('Quality warning or multiple/average readings detected. Review the original source before merging.');
 let eye=null;for(const line of text.split(/[\r\n]+/)){const eyes=[...line.matchAll(/\b(OD|OS|right eye|left eye)\b/gi)].map(x=>/OD|right/i.test(x[0])?'OD':'OS');if(new Set(eyes).size>1){eye=null;result.warnings.push('Bilateral column layout requires manual resolution; column position is not laterality.');continue;}if(eyes.length)eye=eyes[0];if(!eye)continue;
 for(const [key,label]of Object.entries(aliases)){const re=new RegExp('(?:^|[\\s,;])'+label+'\\s*[:=]?\\s*([+-]?\\d+(?:[.,]\\d+)?)\\s*(mm|D|degrees|°)?(?=$|[\\s,;])','ig');for(const m of line.matchAll(re)){if(m[1].includes(',')){result.warnings.push(`${eye} ${key}: ambiguous decimal separator`);continue;}const expected=fields[key][1];if(!m[2]||!(m[2].toLowerCase()===expected.toLowerCase()||expected==='°'&&m[2]==='degrees')){result.warnings.push(`${eye} ${key}: missing or incompatible units; enter manually`);continue;}result.items.push({eye,key,value:m[1],source:{...source,originalLine:line},method:'extracted'});}}
 }
 const groups=new Map();for(const i of result.items){const k=i.eye+i.key;groups.set(k,[...(groups.get(k)||[]),i]);}result.items=[];for(const items of groups.values()){if(items.length>1){result.warnings.push(`${items[0].eye} ${items[0].key}: multiple readings; choose manually`);}else result.items.push(items[0]);}
 if(/Barrett Universal II|barrett_universal/i.test(text)&&/Measured K1/i.test(text)){
 const labels={al:'Axial Length',k1:'Measured K1',k2:'Measured K2',acd:'Optical ACD',lt:'Lens Thickness',wtw:'WTW'};
 const structured=[];for(const [key,label]of Object.entries(labels)){const re=new RegExp(label+'\\s*\\(([RL])\\)\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*\\([^)]*?(mm|D)\\s*\\)','gi');for(const m of text.matchAll(re)){if(m[3].toLowerCase()!==fields[key][1].toLowerCase())continue;structured.push({eye:m[1].toUpperCase()==='R'?'OD':'OS',key,value:m[2],method:'extracted',source:{...source,originalLine:m[0],adapter:'Barrett input explicit R/L labels v1'}});}}if(structured.length)result.items=structured;
 }
 if(!result.items.length)result.warnings.push('No unambiguous, explicitly labeled eye/measurement/unit groups. Complete the shared form manually.');
 if(/total keratometry|\bTK\b|equivalent K|posterior cornea/i.test(text)){result.items=result.items.filter(i=>!['k1','k2'].includes(i.key));result.warnings.push('Nonstandard keratometry detected: K values withheld; select measurement type and review manually.');}return result;
}
export function parseDictation(text){return extractText(text.replace(/\bpoint\b/gi,'.').replace(/\bminus\s*/gi,'-').replace(/\bmillimeters?\b/gi,'mm').replace(/\bdiopters?\b/gi,'D')).items.map(i=>({...i,method:'dictated',source:{transcript:text}}));}
