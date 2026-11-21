import {autoAciol,tableSize} from './placement.js';
import {barrettConstantReference} from './lens-constants.js';
import {validatePayload} from '../extension/barrett/protocol.js';
import {catalog} from './model.js';
import {specs} from './catalog-data.js';

export function barrettModel(model){
 return model==='Sensar AR40E'?'Sensar AR40e':model;
}
export const barrettCatalog=catalog.filter(({model})=>barrettModel(model)===model&&specs[model]?.placement!=='Anterior chamber IOL').concat({model:autoAciol,manufacturer:'Alcon'});
export function barrettPlacement(model){if(model===autoAciol)return 'Anterior chamber IOL';return specs[model]?.placement||'In the capsular bag';}
export function autofillPayload(c,id){
 const s=c.scenarios.find(s=>s.id===id),e=c.eyes[s?.eye];
 if(!s||!e?.enabled)throw Error('Select an included eye scenario');
 let lens=barrettModel(s.lens);
 if(lens===autoAciol){
  const size=tableSize(e.fields.wtw.value);
  if(!size.options.length)throw Error(size.status);
  lens=size.options[0].model;
 }
 const constant=String(s.constant??'').trim()||barrettConstantReference(s.lens)?.value;
 if(!constant&&barrettPlacement(s.lens)==='Anterior chamber IOL')throw Error(s.lens+': enter your verified A-constant for anterior chamber implantation.');
 if(!constant)throw Error('Select Use stored optical constant beside your lens, or enter your verified Barrett A-constant under Lens constants · reference & manual entry.');
 if((c.formula||'Barrett Universal II')!=='Barrett Universal II')throw Error('Select Barrett Universal II');
 if(s.placement!==barrettPlacement(s.lens)||Number(s.adjustment)!==0)throw Error(s.lens+' requires an unadjusted scenario with placement: '+barrettPlacement(s.lens));
 if(e.type!=='Standard keratometry')throw Error('Autofill requires standard keratometry, not TK');
 if(e.fields.acd.value!==''&&e.acdDefinition!=='Epithelium to anterior lens')throw Error('Confirm ACD definition: Epithelium to anterior lens');
 return validatePayload({version:1,eye:s.eye,lens,index:String(e.index),target:String(s.target),constant:String(constant),...Object.fromEntries(['al','k1','k2','acd','lt','wtw'].map(k=>[k,String(e.fields[k].value??'')]))});
}
export function bilateralPayload(c){
 const eyes=['OD','OS'].map(eye=>{
  const scenarios=c.scenarios.filter(s=>s.eye===eye&&s.role==='Primary');
  if(scenarios.length!==1)throw Error('OU requires exactly one primary lens for each eye');
  try{return autofillPayload(c,scenarios[0].id);}catch(e){throw Error(eye+': '+e.message);}
 });
 return validatePayload({version:2,eye:'OU',eyes});
}
export function requestAutofill(c,id){
 const payload=id==='OU'?bilateralPayload(c):autofillPayload(c,id),requestId=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  let sending=false;
  const timeout=()=>{window.removeEventListener('message',receive);reject(Error(sending?'Autofill timed out. Review the official tab before retrying.':'Install the Barrett autofill extension in Edge/Chrome, open this app there, and reload. See Autofill setup.'));};
  const receive=event=>{if(event.source!==window||event.origin!==location.origin||event.data?.channel!=='lens-barrett-response'||event.data.id!==requestId)return;clearTimeout(timer);if(!sending&&event.data.ok){if(event.data.protocolVersion!==3){window.removeEventListener('message',receive);reject(Error('Your Barrett extension needs an update for automatic Calculate. Open chrome://extensions, click Reload on Lens Planning - Barrett Autofill, then refresh this app after saving your case to the local vault. The updated helper will calculate and open Universal Formula.'));return;}sending=true;timer=setTimeout(timeout,60000);window.postMessage({channel:'lens-barrett-request',id:requestId,action:'fill',payload,calculate:true},location.origin);return;}window.removeEventListener('message',receive);event.data.ok?resolve():reject(Error(event.data.error||'Autofill failed'));};
  let timer=setTimeout(timeout,800);
  window.addEventListener('message',receive);
  window.postMessage({channel:'lens-barrett-request',id:requestId,action:'ping'},location.origin);
 });
}
