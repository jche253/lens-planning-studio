import {extractIdentity} from '../../app/identity.js';
import {blank,merge,fields} from '../../app/model.js';
import {readImage} from '../../app/source-reader.js';
import {extractText} from '../../app/extract.js';
import {extractBiometricLayout} from '../../app/biometric-layout.js';
import {annotateAcdDefinitions} from '../../app/acd-definition.js';
import {autofillPayload,bilateralPayload,barrettCatalog,barrettPlacement} from '../../app/barrett-autofill.js';
import {barrettConstantReference} from '../../app/lens-constants.js';
import {mtaPickerSize} from '../../app/placement.js';
function renderSizing(){
 const box=$('#mta-sizing');
 if(!box)return;
 const fit=mtaPickerSize(state.eyes);
 box.innerHTML=`<strong>ACIOL sizing by WTW</strong><p>${escape(fit.notes.join(' '))}</p>`;
}
let state=blank(),busy=false,epoch=0,previewURL;
const $=s=>document.querySelector(s),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(text,error=false){$('#status').textContent=text;$('#status').setAttribute('role',error?'alert':'status');}
function lock(value){busy=value;document.querySelectorAll('input,select,button').forEach(el=>el.disabled=value);}
function reset(){epoch++;state=blank();$('#extra-targets').value='';for(const key of ['name','id','surgeon'])$('#'+key).value='';$('#include-identity').checked=false;renderAlternatives();if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;$('#preview').removeAttribute('src');$('#preview').hidden=true;$('#file').value='';$('#warnings').textContent='';render();}
function render(){
 const s=state.scenarios[0],ref=barrettConstantReference(s.lens);
 $('#shared-lens').innerHTML=`<legend>Lens for both eyes</legend>
  <label>Lens<select data-scenario="lens">${barrettCatalog.map(l=>`<option ${s.lens===l.model?'selected':''}>${escape(l.model)}</option>`).join('')}</select></label>
  ${barrettPlacement(s.lens)==='Anterior chamber IOL'?'<div id="mta-sizing"></div>':''}
  <label>A-constant override<input data-scenario="constant" value="${escape(s.constant)}" placeholder="${ref?'Stored: '+ref.value:'Required: enter verified constant'}" inputmode="decimal"></label>
  <small>${ref?`${escape(ref.label)}: ${escape(ref.value)}. <a href="${escape(ref.source)}" target="_blank" rel="noreferrer">Source</a>`:'No stored optical reference for this lens.'}</small>
`;
 renderSizing();
 $('#shared-lens select').onchange=event=>{
  for(const scenario of state.scenarios){scenario.lens=event.target.value;scenario.placement=barrettPlacement(scenario.lens);scenario.constant='';}
  render();
 };
 $('#shared-lens input').oninput=event=>{
  for(const scenario of state.scenarios)scenario.constant=event.target.value.trim();
 };
 $('#eyes').innerHTML=state.scenarios.map(s=>{
  const e=state.eyes[s.eye];
  return `<fieldset data-side="${s.eye}"><legend>${s.eye} - ${s.eye==='OD'?'Right':'Left'} eye</legend>
  ${['al','k1','k2','acd','lt','wtw'].map(key=>`<label>${fields[key][0]} (${fields[key][1]})<input data-field="${key}" inputmode="decimal" value="${escape(e.fields[key].value)}"></label>`).join('')}
  <label>Target refraction (D)<input data-scenario="target" value="${escape(s.target)}" inputmode="decimal"></label>
  <label>ACD definition<select data-setting="acdDefinition">${['Unknown','Epithelium to anterior lens','Endothelium to anterior lens'].map(v=>`<option ${v===e.acdDefinition?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>K type<select data-setting="type">${['Standard keratometry','Total keratometry','Other'].map(v=>`<option ${v===e.type?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>K index<select data-setting="index">${['1.3375','1.332'].map(v=>`<option ${v===e.index?'selected':''}>${v}</option>`).join('')}</select></label></fieldset>`;
 }).join('');
 $('#eyes').querySelectorAll('input,select').forEach(el=>el.addEventListener('input',()=>{
  const eye=el.closest('fieldset').dataset.side,s=state.scenarios.find(s=>s.eye===eye);
  if(el.dataset.field)state.eyes[eye].fields[el.dataset.field].value=el.value.trim();
  if(el.dataset.field==='wtw')renderSizing();
  if(el.dataset.setting)state.eyes[eye][el.dataset.setting]=el.value;
  if(el.dataset.scenario)s[el.dataset.scenario]=el.value.trim();

 }));
}
async function importFile(file){
 if(busy||!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)){status('Choose a PNG, JPEG or WebP screenshot.',true);return;}
 if(file.size>20_000_000){status('Maximum screenshot size is 20 MB.',true);return;}
 // Details typed before the first screenshot belong to this case.
 const firstImport=!previewURL;
 const typed=Object.fromEntries(['name','id','surgeon'].map(key=>[key,firstImport?$('#'+key).value:'']));
 const include=firstImport&&$('#include-identity').checked;
 reset();
 for(const [key,value] of Object.entries(typed))$('#'+key).value=value;
 $('#include-identity').checked=include;
 const ticket=epoch;lock(true);status('Reading screenshot locally...');
 previewURL=URL.createObjectURL(file);$('#preview').src=previewURL;$('#preview').hidden=false;
 try{
  const read=await readImage(file);if(ticket!==epoch)return;
  const parsed=read.columns?extractBiometricLayout(read.columns):extractText(read.text);
  state.sourceObservations=parsed.observations||[];
  const person=extractIdentity(read.identityText||read.text);
  for(const key of ['name','id','surgeon'])$('#'+key).value=typed[key]||person.identity[key]||'';
  parsed.warnings.push(...person.warnings);
  if(!read.columns&&/pseudophakic|aphakic/i.test(read.text))state.sourceObservations.push({eye:'Source',label:'Unresolved source lens status',value:'Aphakic/pseudophakic noted; laterality was not identified. Review the screenshot.'});
  if(read.barrettInputs){for(const sc of state.scenarios){const target=read.barrettInputs.targets[sc.eye];if(target!==undefined)sc.target=target;if(read.barrettInputs.constant)sc.constant=read.barrettInputs.constant;}parsed.warnings.push('Barrett input form: verify the selected lens matches the source A-constant.');}
  const conflicts=merge(state,annotateAcdDefinitions(parsed.items,read));
  $('#warnings').textContent=[...parsed.warnings,...state.sourceObservations.map(o=>o.eye+': '+o.value),...(conflicts.length?['Conflicting measurements require manual review.']:[])].join(' ');
  render();if(!parsed.items.length){status('No measurements could be read. Enter them manually or import a clearer screenshot.',true);return;}status(`Read ${parsed.items.length} measurements. Compare every input with the screenshot, choose your lens, then choose Prefill Barrett.`);
 }catch(e){status('Could not read screenshot: '+e.message+'. You can enter measurements manually.',true);}
 finally{if(ticket===epoch)lock(false);}
}
$('#file').addEventListener('change',e=>importFile(e.target.files[0]));
$('#clear').addEventListener('click',()=>{if(!busy){reset();status('Case cleared.');}});
$('#drop').addEventListener('dragover',e=>e.preventDefault());
$('#drop').addEventListener('drop',e=>{e.preventDefault();importFile(e.dataTransfer.files[0]);});
document.addEventListener('paste',e=>{const file=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'))?.getAsFile();if(file){e.preventDefault();importFile(file);}});
function renderAlternatives(){
 $('#alternatives').innerHTML=barrettCatalog.map(l=>{const ref=barrettConstantReference(l.model);return `<div><label><input type="checkbox" data-alt="${escape(l.model)}"> ${escape(l.model)}</label><label>A-constant <input data-override inputmode="decimal" placeholder="${escape(ref?.value||'Required')}" aria-label="${escape(l.model)} A-constant"></label></div>`;}).join('');
}
renderAlternatives();
document.querySelectorAll('[data-eye]').forEach(button=>button.addEventListener('click',async()=>{
 if(busy)return;
 try{
  const eye=button.dataset.eye;
  const make=c=>eye==='OU'?bilateralPayload(c):autofillPayload(c,c.scenarios.find(s=>s.eye===eye).id);
  const raw=$('#extra-targets').value.trim();
  const targets=raw?raw.split(',').map(v=>v.trim()):[];
  if(targets.some(v=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||Math.abs(Number(v))>10))throw Error('Enter target values from -10 to +10 D, separated by commas (for example: 0, -1.00).');
  const uniqueTargets=[...new Set(targets.map(Number))];
  const payloads=[],keys=new Set();
  function addLens(c){
   for(const target of [null,...uniqueTargets]){
    const scenario=structuredClone(c);if(target!==null)for(const sc of scenario.scenarios)sc.target=String(target);
    const p=make(scenario),key=JSON.stringify(p, (k,v)=>k==='target'||k==='constant'?Number(v):v);
    if(!keys.has(key)){keys.add(key);payloads.push(p);}
   }
  }
  addLens(state);
  for(const choice of document.querySelectorAll('[data-alt]:checked')){
   const c=structuredClone(state);for(const sc of c.scenarios){sc.lens=choice.dataset.alt;sc.placement=barrettPlacement(sc.lens);sc.constant=choice.closest('div').querySelector('[data-override]').value.trim();}
   addLens(c);
  }
  const identity=$('#include-identity').checked?Object.fromEntries(['name','id','surgeon'].map(key=>[key,$('#'+key).value.trim()])):undefined;
  const detailCount=identity?Object.values(identity).filter(Boolean).length:0;
  if(identity&&!detailCount)throw Error('Enter a physician name, patient last name or patient ID to include.');
  lock(true);let completed=0;
  for(const payload of payloads){
   const lens=(payload.eyes?.[0]||payload).lens;
   status(`Opening ${lens} (${completed+1} of ${payloads.length})...`);
   const response=await chrome.runtime.sendMessage({action:'fill',payload,identity,calculate:false});
   if(!response?.ok)throw Error(`${completed} of ${payloads.length} filled. ${lens}: ${response?.error||'No response from extension.'}`);
   if(detailCount&&response.identityCount!==detailCount)throw Error('Identification transfer could not be confirmed. Reload the extension and reopen the helper before retrying.');
   completed++;
  }
  status(`Filled ${completed} official Barrett ${completed===1?'tab':'tabs'}. ${detailCount?detailCount+' identification field(s) verified per tab. ':''}Click Calculate on the official site when ready.`);
 }catch(e){status(e.message,true);}finally{lock(false);}
}));
render();
