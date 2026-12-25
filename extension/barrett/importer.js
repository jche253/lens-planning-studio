import {initContributions} from './contributions.js';
import {correctionExample,addCorrection} from '../../app/ocr-corrections.js';
import {extractIdentity} from '../../app/identity.js';
import {blank,merge,fields,change} from '../../app/model.js';
import {readScreenshot} from '../../app/ocr-retry.js';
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
let pending=[],transferIdentity,transferDetailCount=0;
const completed=new Map(),sources=new Map(),conflicts=new Map();
let sourceSequence=0,currentSourceId,currentRedactionRows=[];
const manualFields=new Set(),identityEdited=new Set();

const $=s=>document.querySelector(s),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const correctionStorage='barrett-ocr-corrections-v1';
let correctionExamples=[];
try{const saved=JSON.parse(localStorage.getItem(correctionStorage)||'{}');$('#save-corrections').checked=saved.enabled===true;correctionExamples=Array.isArray(saved.examples)?saved.examples.slice(-200):[];}catch{}
function correctionCount(){$('#correction-count').textContent=correctionExamples.length+' saved examples';}
function saveCorrections(){try{localStorage.setItem(correctionStorage,JSON.stringify({enabled:$('#save-corrections').checked,examples:correctionExamples}));correctionCount();}catch{status('Correction examples could not be saved locally.',true);}}
$('#save-corrections').onchange=saveCorrections;
$('#clear-corrections').onclick=()=>{correctionExamples=[];saveCorrections();};
$('#export-corrections').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,examples:correctionExamples},null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='ocr-corrections.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
// Save on committed edits (blur/change), not every intermediate keystroke.
document.addEventListener('change',event=>{const input=event.target;if(!input.dataset.field||!$('#save-corrections').checked)return;const eye=input.closest('[data-side]').dataset.side,field=state.eyes[eye].fields[input.dataset.field];const example=correctionExample({key:input.dataset.field,value:field.value,source:field.source});if(example){correctionExamples=addCorrection(correctionExamples,example);saveCorrections();}});
correctionCount();
const contributions=initContributions(()=>{
 if(!previewURL)return null;
 const values={OD:{},OS:{}};let layout='Other';
 for(const eye of ['OD','OS'])for(const key of ['al','k1','k2']){
  const field=state.eyes[eye].fields[key];
  if(field.source?.sourceId!==currentSourceId)continue;
  values[eye][key]=field.value;
  const detected=field.source?.layout||'';
  if(/lenstar/i.test(detected))layout='Lenstar';
  else if(/iolmaster/i.test(detected))layout='IOLMaster';
  else if(/barrett/i.test(detected))layout='Barrett form';
 }
 return {url:previewURL,values,layout,redactionRows:currentRedactionRows};
});
function status(text,error=false){$('#status').textContent=text;$('#status').setAttribute('role',error?'alert':'status');}
function lock(value){busy=value;document.querySelectorAll('input,select,button').forEach(el=>el.disabled=value);if(!value)contributions.refresh();}
function reset(){contributions.invalidate();epoch++;manualFields.clear();identityEdited.clear();currentSourceId=null;currentRedactionRows=[];pending=[];completed.clear();conflicts.clear();for(const url of sources.values())URL.revokeObjectURL(url);sources.clear();$('#retry').hidden=true;$('#completed').innerHTML='';$('#completed-panel').hidden=true;$('#upload-label').textContent='Choose screenshot';state=blank();$('#extra-targets').value='';for(const key of ['name','id','surgeon'])$('#'+key).value='';$('#include-identity').checked=false;renderAlternatives();previewURL=null;$('#preview').removeAttribute('src');$('#preview').hidden=true;$('#file').value='';$('#warnings').textContent='';render();contributions.refresh();}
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
  for(const scenario of state.scenarios)scenario.constant=event.target.value.trim();renderReadiness();
 };
 $('#eyes').innerHTML=state.scenarios.map(s=>{
  const e=state.eyes[s.eye];
  return `<fieldset data-side="${s.eye}"><legend>${s.eye} - ${s.eye==='OD'?'Right':'Left'} eye</legend>
  ${['al','k1','k2','acd','lt','wtw'].map(key=>`<label>${fields[key][0]} (${fields[key][1]})<input data-field="${key}" inputmode="decimal" value="${escape(e.fields[key].value)}"></label>${fieldTools(s.eye,key)}`).join('')}
  <div class="eye-issues" data-issues="${s.eye}"></div><label>Target refraction (D)<input data-scenario="target" value="${escape(s.target)}" inputmode="decimal"></label>
  <label>ACD definition<select data-setting="acdDefinition">${['Unknown','Epithelium to anterior lens','Endothelium to anterior lens'].map(v=>`<option ${v===e.acdDefinition?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>K type<select data-setting="type">${['Standard keratometry','Total keratometry','Other'].map(v=>`<option ${v===e.type?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>K index<select data-setting="index">${['1.3375','1.332'].map(v=>`<option ${v===e.index?'selected':''}>${v}</option>`).join('')}</select></label></fieldset>`;
 }).join('');
 $('#eyes').querySelectorAll('input,select').forEach(el=>el.addEventListener('input',()=>{
  const eye=el.closest('fieldset').dataset.side,s=state.scenarios.find(s=>s.eye===eye);
  if(el.dataset.field){const field=state.eyes[eye].fields[el.dataset.field];manualFields.add(eye+'.'+el.dataset.field);change(state,eye,el.dataset.field,el.value.trim(),'manual',field.source);conflicts.delete(eye+'.'+el.dataset.field);el.closest('label').nextElementSibling.outerHTML=fieldTools(eye,el.dataset.field);}
  if(el.dataset.field==='wtw')renderSizing();
  if(el.dataset.setting)state.eyes[eye][el.dataset.setting]=el.value;
  if(el.dataset.scenario)s[el.dataset.scenario]=el.value.trim();
  renderReadiness();

 }));
 renderReadiness();
}
function fieldTools(eye,key){
 const field=state.eyes[eye].fields[key],incoming=conflicts.get(eye+'.'+key);
 const source=incoming?.source||field.source||(previewURL?{sourceId:currentSourceId}:null);
 return `<div class="field-note">${incoming?'Screenshot reads '+escape(incoming.value)+'. Your value is retained. ':''}${source?.candidates?.length>1?'OCR readings differ: '+source.candidates.map(escape).join(', ')+'. ':''}${source?.sourceId?`<button class="source-button" data-source-eye="${eye}" data-source-key="${key}" type="button">View source</button>`:''}${incoming?`<button class="source-button" data-accept-eye="${eye}" data-accept-key="${key}" type="button">Use ${escape(incoming.value)}</button>`:''}</div>`;
}
function renderReadiness(){
 for(const scenario of state.scenarios){
  const box=document.querySelector('[data-issues="'+scenario.eye+'"]');
  if(!box)continue;
  let message='Ready to prefill';
  try{autofillPayload(state,scenario.id);}catch(error){message=error.message;}
  const key=message.match(/^(al|k1|k2|acd|lt|wtw):/)?.[1];
  box.innerHTML=key?`<button class="issue-link" data-focus-eye="${scenario.eye}" data-focus-key="${key}">${escape(fields[key][0]+': '+message.split(': ').slice(1).join(': '))}</button>`:escape(message);
  for(const input of box.closest('fieldset').querySelectorAll('[data-field]'))input.setAttribute('aria-invalid',String(input.dataset.field===key));
 }
 try{bilateralPayload(state);$('#ou-readiness').textContent='Both eyes ready';}
 catch(error){$('#ou-readiness').textContent='Both eyes: '+error.message;}
}
document.addEventListener('click',async event=>{
 const el=event.target;
 if(el.dataset.focusKey)document.querySelector(`[data-side="${el.dataset.focusEye}"] [data-field="${el.dataset.focusKey}"]`).focus();
 if(el.dataset.acceptKey){
  const key=el.dataset.acceptEye+'.'+el.dataset.acceptKey,item=conflicts.get(key);
  change(state,item.eye,item.key,item.value,'extracted',item.source);conflicts.delete(key);pending=[];$('#retry').hidden=true;render();
 }
 if(!el.dataset.sourceKey)return;
 const key=el.dataset.sourceEye+'.'+el.dataset.sourceKey;
 const field=conflicts.get(key)||state.eyes[el.dataset.sourceEye].fields[el.dataset.sourceKey];
 const source=field.source||(previewURL?{sourceId:currentSourceId}:null),url=sources.get(source?.sourceId);if(!url)return;
 const img=new Image();img.src=url;await img.decode();
 const region=source.region;
 const crop=region&&Number.isFinite(region.x)&&Number.isFinite(region.y)&&region.width>0&&region.height>0?region:{x:0,y:0,width:img.width,height:img.height};
 const x=Math.max(0,crop.x-12),y=Math.max(0,crop.y-8),width=Math.min(img.width-x,crop.width+24),height=Math.min(img.height-y,crop.height+16);
 const canvas=$('#source-crop'),scale=Math.min(5,1200/width);canvas.width=width*scale;canvas.height=height*scale;
 canvas.getContext('2d').drawImage(img,x,y,width,height,0,0,canvas.width,canvas.height);
 $('#source-title').textContent=el.dataset.sourceEye+' · '+fields[el.dataset.sourceKey][0];
 $('#source-note').textContent=source.candidates?.length>1?'OCR alternatives: '+source.candidates.join(', '):'Compare the source with the editable measurement.';
 $('#source-dialog').showModal();
});
$('#close-source').onclick=()=>$('#source-dialog').close();
async function importFile(file){
 if(busy||!file||contributions.isOpen())return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)){status('Choose a PNG, JPEG or WebP screenshot.',true);return;}
 if(file.size>20_000_000){status('Maximum screenshot size is 20 MB.',true);return;}
 const firstImport=!previewURL;
 const uploadToken=await contributions.beforeImport();
 const ticket=epoch;pending=[];$('#retry').hidden=true;
 lock(true);status('Reading screenshot locally...');
 const sourceId=String(++sourceSequence),url=URL.createObjectURL(file);
 try{
  const {read,parsed,recovered}=await readScreenshot(file,(attempt,limit,missing)=>{
   status(`Looking for ${missing.join(', ')}. Retry ${attempt} of ${limit}...`);
  });
  if(ticket!==epoch){URL.revokeObjectURL(url);return;}
  if(!parsed.items.length&&!parsed.unresolved?.length){URL.revokeObjectURL(url);status('No measurements could be read. Current case retained.',true);return;}
  contributions.invalidate();sources.set(sourceId,url);currentSourceId=sourceId;currentRedactionRows=read.redactionRows;previewURL=url;$('#preview').src=url;$('#preview').hidden=false;
  $('#upload-label').textContent='Add / replace screenshot';
  state.sourceObservations=parsed.observations||[];
  const person=extractIdentity(read.identityText||read.text);
  for(const key of ['name','id','surgeon'])if(!identityEdited.has(key))$('#'+key).value=$('#'+key).value||person.identity[key]||'';
  parsed.warnings.push(...person.warnings);
  if(!read.columns&&/pseudophakic|aphakic/i.test(read.text))state.sourceObservations.push({eye:'Source',label:'Unresolved source lens status',value:'Aphakic/pseudophakic noted; laterality was not identified. Review the screenshot.'});
  if(firstImport&&read.barrettInputs){for(const sc of state.scenarios){const target=read.barrettInputs.targets[sc.eye];if(target!==undefined)sc.target=target;if(read.barrettInputs.constant)sc.constant=read.barrettInputs.constant;}parsed.warnings.push('Barrett input form: verify the selected lens matches the source A-constant.');}
  for(const item of parsed.unresolved||[]){const field=state.eyes[item.eye].fields[item.key];if(!field.value&&!manualFields.has(item.eye+'.'+item.key))field.source={...item.source,sourceId};}
  for(const eye of ['OD','OS'])for(const key of ['al','k1','k2']){const field=state.eyes[eye].fields[key];if(!field.value&&!field.source)field.source={sourceId,layout:read.columns?.find(c=>c.eye===eye)?.layout||'other',originalText:'',candidates:[]};}
  const imported=annotateAcdDefinitions(parsed.items,read).map(item=>({...item,source:{...item.source,sourceId}}));
  const keptEmpty=imported.filter(item=>manualFields.has(item.eye+'.'+item.key)&&state.eyes[item.eye].fields[item.key].value==='');
  const incomingConflicts=[...merge(state,imported.filter(item=>!keptEmpty.includes(item))),...keptEmpty];
  for(const item of imported)conflicts.delete(item.eye+'.'+item.key);
  for(const item of incomingConflicts)conflicts.set(item.eye+'.'+item.key,item);
  $('#warnings').textContent=[...parsed.warnings,...state.sourceObservations.map(o=>o.eye+': '+o.value),...(incomingConflicts.length?['Conflicting measurements require manual review.']:[])].join(' ');
  const note=recovered.length?` Recovered ${recovered.join(', ')} on retry.`:'';
  render();status(`Read ${parsed.items.length} measurements.${note} Compare every input with the screenshot, choose your lens, then choose Prefill Barrett.`);
  void contributions.onImport(file,read,uploadToken);
 }catch(e){if(!sources.has(sourceId))URL.revokeObjectURL(url);status('Could not read screenshot: '+e.message+'. You can enter measurements manually.',true);}
 finally{if(ticket===epoch){lock(false);$('#file').value='';}}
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
$('#build-info').textContent='Version '+chrome.runtime.getManifest().version;
fetch('ui/build-info.json').then(r=>r.json()).then(info=>{$('#build-info').textContent+=' · Built '+info.builtAt.slice(0,10);}).catch(()=>{});
document.addEventListener('input',event=>{if(['name','id','surgeon'].includes(event.target.id))identityEdited.add(event.target.id);pending=[];$('#retry').hidden=true;});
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
  transferIdentity=identity;transferDetailCount=detailCount;
  pending=payloads.map(payload=>({payload,key:JSON.stringify({payload,identity})})).filter(item=>!completed.has(item.key));
  if(!pending.length){status('These calculations are already open. Use Opened calculations below, or change the lens or target for additional calculations.');return;}
  await sendPending();
 }catch(e){status(e.message,true);}
}));
async function sendPending(){
 if(busy)return;
 const total=pending.length;let count=0;lock(true);
 try{
  while(pending.length){
   const item=pending[0],lens=(item.payload.eyes?.[0]||item.payload).lens;
   status(`Opening ${lens} (${count+1} of ${total})...`);
   const response=await chrome.runtime.sendMessage({action:'fill',payload:item.payload,identity:transferIdentity,calculate:false});
   if(!response?.ok)throw Error(response?.error||'No response from extension.');
   completed.set(item.key,{...item,tabId:response.tabId});
   pending.shift();count++;renderCompleted();
   if(transferDetailCount&&response.identityCount!==transferDetailCount)throw Error('Identification transfer could not be confirmed. Reload the extension and reopen the helper before retrying.');
  }
  status(`Filled ${count} official Barrett ${count===1?'tab':'tabs'}. ${transferDetailCount?transferDetailCount+' identification field(s) verified per tab. ':''}Click Calculate on the official site when ready.`);
 }catch(error){status(`${count} filled; ${pending.length} remaining. ${error.message}`,true);}
 finally{lock(false);$('#retry').hidden=!pending.length;}
}
function renderCompleted(){
 $('#completed-panel').hidden=!completed.size;
 $('#completed').replaceChildren();
 for(const entry of completed.values()){
  const eyes=entry.payload.eyes||[entry.payload],button=document.createElement('button');
  button.textContent=eyes.map(e=>e.eye+' '+e.lens+' '+e.target+' D').join(' / ');
  button.onclick=async()=>{
   try{await chrome.tabs.update(entry.tabId,{active:true});}
   catch{completed.delete(entry.key);renderCompleted();status('That tab was closed. Prefill again to reopen this calculation.');}
  };
  $('#completed').append(button);
 }
}
$('#retry').onclick=sendPending;

render();
