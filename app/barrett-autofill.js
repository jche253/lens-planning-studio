import {validatePayload} from '../extension/barrett/protocol.js';
export function autofillPayload(c,id){
 const s=c.scenarios.find(s=>s.id===id),e=c.eyes[s?.eye];
 if(!s||!e?.enabled)throw Error('Select an included eye scenario');
 if(s.constant==null||String(s.constant).trim()==='')throw Error('Enter the verified Barrett A-constant in Lens planning → Lens constants · reference & manual entry.');
 if((c.formula||'Barrett Universal II')!=='Barrett Universal II')throw Error('Select Barrett Universal II');
 if(s.placement!=='In the capsular bag'||Number(s.adjustment)!==0)throw Error('Autofill supports unadjusted in-the-bag scenarios only');
 if(e.type!=='Standard keratometry')throw Error('Autofill requires standard keratometry, not TK');
 if(e.fields.acd.value!==''&&e.acdDefinition!=='Epithelium to anterior lens')throw Error('Confirm ACD definition: Epithelium to anterior lens');
 if(/lasik|prk|refractive|\brk\b/i.test(c.patient.history||''))throw Error('Prior corneal refractive surgery requires a specialized workflow');
 if((c.sourceObservations||[]).some(o=>o.eye===s.eye&&/pseudophakic|aphakic/i.test(o.value)))throw Error('Autofill does not support pseudophakic or aphakic eyes');
 return validatePayload({version:1,eye:s.eye,lens:s.lens,index:String(e.index),target:String(s.target),constant:String(s.constant),...Object.fromEntries(['al','k1','k2','acd','lt','wtw'].map(k=>[k,String(e.fields[k].value??'')]))});
}
export function requestAutofill(c,id){
 const payload=autofillPayload(c,id),requestId=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  let sending=false;
  const timeout=()=>{window.removeEventListener('message',receive);reject(Error(sending?'Autofill timed out. Review the official tab before retrying.':'Install the Barrett autofill extension in Edge/Chrome, open this app there, and reload. See Autofill setup.'));};
  const receive=event=>{if(event.source!==window||event.origin!==location.origin||event.data?.channel!=='lens-barrett-response'||event.data.id!==requestId)return;clearTimeout(timer);if(!sending&&event.data.ok){sending=true;timer=setTimeout(timeout,25000);window.postMessage({channel:'lens-barrett-request',id:requestId,action:'fill',payload},location.origin);return;}window.removeEventListener('message',receive);event.data.ok?resolve():reject(Error(event.data.error||'Autofill failed'));};
  let timer=setTimeout(timeout,800);
  window.addEventListener('message',receive);
  window.postMessage({channel:'lens-barrett-request',id:requestId,action:'ping'},location.origin);
 });
}
