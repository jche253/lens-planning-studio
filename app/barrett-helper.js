import {providers} from './formula-providers.js';
import {autofillPayload} from './barrett-autofill.js';

export const termsURL='https://www.apacrs.org/disclaimer.asp?info=6';
// Explicit allowlist: never include identity, source files, free text or results.
export function helperPackets(c){
 return c.scenarios.filter(s=>c.eyes[s.eye]?.enabled).map(s=>{
  const e=c.eyes[s.eye];
  const rows=[['K index',e.index,''],['Axial length',e.fields.al.value,'mm'],['K1',e.fields.k1.value,'D'],['K2',e.fields.k2.value,'D'],['Optical ACD',e.fields.acd.value,'mm'],['Lens thickness',e.fields.lt.value,'mm'],['WTW',e.fields.wtw.value,'mm'],['Target refraction',s.target,'D'],['A-constant',s.constant,'']];
  return {eye:s.eye,lens:s.lens,placement:s.placement,type:e.type,acdDefinition:e.acdDefinition,rows:rows.map(([label,value,unit])=>({label,value:value==null?'':String(value),unit}))};
 });
}

let helper;
export function closeBarrettHelper(){if(helper&&!helper.closed)helper.close();helper=null;}
export function openBarrettHelper(c,onOpenPlanning){
 closeBarrettHelper();
 helper=window.open('about:blank','lens-manual-helper','popup,width=540,height=820');
 if(!helper)throw Error('Allow pop-ups for this app to open the desktop helper.');
 const w=helper,d=w.document;
 d.title='Manual Barrett input helper';
 const add=(tag,text,parent=d.body)=>{const el=d.createElement(tag);el.textContent=text;parent.append(el);return el;};
 add('style','body{font:16px system-ui;margin:24px;color:#182b35;background:#f5f8fa}h1{font-size:24px}article{background:white;padding:16px;border:1px solid #cddbe2;border-radius:12px;margin:18px 0}p{line-height:1.5}a{display:block;margin:12px 0;color:#075b78}table{width:100%;border-collapse:collapse}td{padding:9px 4px;border-bottom:1px solid #e1e8ed}button{padding:7px;cursor:pointer}small{display:block}#status{position:sticky;top:0;background:#fff2bf;padding:12px}');
 add('h1','Manual Barrett input helper');
 const status=add('p','Current input snapshot · compare every value with the source before use.');status.id='status';status.setAttribute('role','status');
 add('h2','Looking for one-click autofill?');
 add('p','This is the manual-copy window. The extension autofill buttons are in the main app under Lens planning, inside each eye/lens scenario.');
 if(onOpenPlanning){const go=add('button','Go to autofill in Lens planning');go.onclick=()=>{onOpenPlanning();w.close();};}
 for(const s of c.scenarios.filter(s=>c.eyes[s.eye]?.enabled)){
  let readiness;try{autofillPayload(c,s.id);readiness='Inputs ready for autofill. Extension connection is checked when you click Autofill.';}catch(e){readiness=e.message;}
  add('p',`${s.eye} · ${s.lens}: ${readiness}`);
 }
 add('p','Use the official calculator yourself in a separate browser window. This helper copies individual values only; it does not calculate, submit inputs, read the website or import results.');
 for(const [label,url] of [['Read APACRS terms',termsURL],['Open official Barrett Universal II calculator',providers['Barrett Universal II'].url]]){const a=add('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
 add('p','Internal-use workflow. Distribution or providing Barrett calculations to customers requires separate rights review. This helper does not establish permission or affiliation.');
 const packets=helperPackets(c);
 if(!packets.length)add('p','No included eye scenarios. Add a scenario in Lens planning.');
 for(const p of packets){
  const article=add('article','');add('h2',`${p.eye} · ${p.lens}`,article);
  add('p',`${p.placement} · ${p.type}. ACD definition: ${p.acdDefinition}. Verify lens model, Barrett-specific constant and measurement definitions on the provider site.`,article);
  if(p.placement!=='In the capsular bag')add('p','Placement requires separate review; do not assume the calculator supports this scenario.',article);
  const table=add('table','',article);
  for(const row of p.rows){const tr=add('tr','',table);add('td',row.label,tr);add('td',row.value===''?'Not provided':`${row.value} ${row.unit}`,tr);const cell=add('td','',tr),button=add('button','Copy',cell);button.disabled=row.value==='';button.setAttribute('aria-label',`Copy ${p.eye} ${row.label}`);button.onclick=async()=>{try{await w.navigator.clipboard.writeText(row.value);status.textContent=`Copied ${p.eye} ${row.label}. Paste into the matching official field.`;}catch{status.textContent='Clipboard unavailable. Select and copy the displayed value manually.';}};}
 }
 add('small','Patient identifiers are omitted. Measurements may still be sensitive. Clipboard contents remain until replaced. Close this window when finished. No results are saved by this helper.');
 const original=JSON.stringify(packets),revision=c.revision;
 const timer=setInterval(()=>{if(w.closed){clearInterval(timer);return;}if(c.revision!==revision||JSON.stringify(helperPackets(c))!==original){status.textContent='STALE — case changed. Close and reopen the helper for current inputs.';d.querySelectorAll('button').forEach(b=>b.disabled=true);}},300);
 w.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
