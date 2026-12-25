import {prepareAutomaticCrop} from './measurement-crops.js';
export const contributionURL='https://script.google.com/macros/s/AKfycbwGRd-d5_bIdTaNFZX4MUFMcp77_JznqMDEdeT8mIlI_db2TCY_q-JoXqlbPRFcsAlRcg/exec';
const origins=['https://script.google.com/*','https://script.googleusercontent.com/*'];
const storageKey='barrett-contribution-v1';

async function upload(request,signal){
 const response=await fetch(contributionURL,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(request),credentials:'omit',redirect:'follow',signal});
 if(!response.ok)throw Error('The contribution service is unavailable.');
 let result;
 try{result=await response.json();}catch{throw Error('The contribution service needs updating. Contact the owner.');}
 if(!result.ok)throw Error(result.error||'Upload failed.');
 if(!/^[a-f0-9]{32}$/.test(result.receipt||''))throw Error('No valid receipt returned.');
 return result.receipt;
}

// Only the standalone extension page calls this module. No content-script relay.
export function initContributions(getSource){
 const $=id=>document.getElementById(id);
 const dialog=$('contribution-dialog'),canvas=$('contribution-source'),preview=$('contribution-preview');
 function readSettings(){
  try{
   const raw=localStorage.getItem(storageKey);
   const saved=raw===null?{enabled:true}:JSON.parse(raw);
   if(saved.enabled!==true)return {enabled:false};
   // 0.14.0 stored an unchecked automatic option as autoVerified:false.
   // A default preference never counts as confirmation of the source.
   const preference=saved.automatic??(saved.autoVerified!==false);
   return /^[a-f0-9]{64}$/.test(saved.token||'')?{...saved,automatic:preference}:{enabled:true,automatic:preference};
  }catch{return {enabled:false};}
 }
 let settings=readSettings(),image,selection,staged,source,dragStart,sending=false,connecting=false,revision=0;
 let automatic;
 const autoToggle=$('contribution-auto'),setup=$('automatic-setup');
 $('contribution-token').value=settings.token||'';
 const message=(text)=>{$('contribution-status').textContent=text;};
 function refresh(){
  $('contribute').hidden=!settings.enabled;
  $('contribute').disabled=!getSource()||sending||connecting;
  $('contribution-enabled').checked=settings.enabled;
  $('automatic-option').hidden=!settings.enabled;
  autoToggle.checked=settings.automatic===true;
  autoToggle.disabled=connecting||sending||!settings.enabled;
  $('contribution-token').disabled=!!settings.token||sending||connecting;
  $('contribution-enabled').disabled=sending;
  $('contribution-send').disabled=!staged||sending||!settings.enabled;
  $('contribution-close').disabled=sending;
 }
 function discard(){revision++;image=null;source=null;selection=null;staged=null;dragStart=null;preview.removeAttribute('src');preview.hidden=true;canvas.width=1;canvas.height=1;}
 function cancelAutomatic(){
  automatic?.abort();
  automatic=null;
 }
 function invalidate(){cancelAutomatic();discard();if(dialog.open)dialog.close();if(setup.open)setup.close();message('');refresh();}
 window.addEventListener('storage',event=>{
  if(event.key!==storageKey&&event.key!==null)return;
  settings=readSettings();$('contribution-enabled').checked=settings.enabled===true;$('contribution-token').value=settings.token||'';
  if(!sending)invalidate();
  message(!settings.enabled?'Contributions turned off in another tab.':!settings.automatic?'Automatic sharing is off.':settings.autoVerified?'Automatic sharing enabled for future imports.':'Confirm sources on the next import.');
 });
 $('contribution-enabled').onchange=async()=>{
  settings=$('contribution-enabled').checked?{enabled:true,automatic:false}:{enabled:false};
  localStorage.setItem(storageKey,JSON.stringify(settings));
  $('contribution-token').value='';
  invalidate();
  if(settings.enabled){message('Choose a measurement crop to contribute.');return;}
  message('Contributions are off. Previously sent crops remain in the collection.');
  try{await chrome.permissions.remove({origins});}catch{}
 };
 async function connect(ticket,autoVerified=false){
  const manualToken=$('contribution-token').value.trim();
  if(manualToken&&!/^[a-f0-9]{64}$/.test(manualToken))throw Error('Check the access code or clear it for automatic enrollment.');
  const allowed=await chrome.permissions.request({origins});
  if(!allowed)throw Error('Google connection permission was declined. Try again to reconnect.');
  await navigator.locks.request(storageKey,async()=>{
   if(ticket!==revision||!readSettings().enabled)return;
   const saved=readSettings();
   if(saved.token){
    settings=autoVerified?{...saved,automatic:true,autoVerified:true}:saved;
    if(autoVerified)localStorage.setItem(storageKey,JSON.stringify(settings));
    return;
   }
   let token=manualToken,label;
   if(!token){
    const response=await fetch(contributionURL,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'register',optIn:true}),signal:AbortSignal.timeout(30000)});
    const enrollment=await response.json();
    if(!response.ok||!enrollment.ok||!/^[a-f0-9]{64}$/.test(enrollment.token||''))throw Error(enrollment.error||'Could not enroll. Try again or use an owner-issued code.');
    token=enrollment.token;label=enrollment.label;
   }
   if(ticket!==revision||!readSettings().enabled)return;
   settings={enabled:true,token,label,automatic:autoVerified||saved.automatic,autoVerified};
   localStorage.setItem(storageKey,JSON.stringify(settings));
   $('contribution-token').value=token;
  });
 }
 function optOut(){
  cancelAutomatic();
  settings={...readSettings(),automatic:false,autoVerified:false};
  localStorage.setItem(storageKey,JSON.stringify(settings));
  refresh();
  message('Automatic sharing is off. You can still send a reviewed crop.');
 }
 function setupAutomatic(){
  const ticket=revision;
  return new Promise(resolve=>{
   const confirm=$('automatic-confirm');
   let token;
   setup.onclose=()=>resolve(ticket===revision?token:undefined);
   setup.oncancel=event=>{event.preventDefault();$('automatic-off').click();};
   $('automatic-off').onclick=()=>{revision++;optOut();setup.close();};
   confirm.onclick=async()=>{
    connecting=true;confirm.disabled=true;
    try{
     await connect(ticket,true);
     if(ticket===revision){
      token=automaticToken();
      if(token)message('Automatic sharing is on for future imports.');
     }
    }catch(error){
     if(ticket===revision){optOut();message('Automatic sharing is off. '+error.message);}
    }finally{
     connecting=false;confirm.disabled=false;refresh();
     if(ticket===revision)setup.close();
    }
   };
   setup.showModal();
  });
 }
 autoToggle.onchange=()=>autoToggle.checked?setupAutomatic():optOut();
 function automaticToken(){
  const saved=readSettings();
  return saved.enabled&&saved.automatic===true&&saved.autoVerified===true?saved.token:undefined;
 }
 function beforeImport(){
  const saved=readSettings();
  if(!saved.enabled||!saved.automatic)return;
  return automaticToken()||setupAutomatic();
 }
 async function onImport(file,read,token){
  if(!token||automaticToken()!==token)return;
  const controller=new AbortController();
  automatic=controller;
  const {signal}=controller;
  const active=()=>!signal.aborted&&automaticToken()===token;
  message('Checking measurement crops locally…');
  try{
   if(!await chrome.permissions.contains({origins}))throw Error('Google permission is missing. Re-enable automatic sharing to reconnect.');
   if(!active())return;
   const crop=await prepareAutomaticCrop(file,read,signal);
   if(!active())return;
   if(!crop){message('No eligible numeric crops. This import stayed local.');return;}
   const saved=readSettings();
   if(!saved.enabled||!saved.automatic||saved.autoVerified!==true||saved.token!==token)return;
   message('Sending isolated measurement digits…');
   // This is the user's standing confirmation for synthetic or already
   // de-identified inputs. Manual review settings alone never qualify.
   const receipt=await upload({...crop,token,attested:saved.autoVerified},AbortSignal.any([signal,AbortSignal.timeout(45000)]));
   if(active())message('Automatic contribution saved. Receipt: '+receipt);
  }catch(error){
   if(active())message('Automatic upload unconfirmed. '+(error.name==='TimeoutError'?'No receipt received.':error.message));
  }finally{
   if(automatic===controller)automatic=null;
  }
 }
 $('contribute').onclick=async()=>{
  const current=getSource();if(!settings.enabled||!current||sending||connecting)return;
  cancelAutomatic();
  discard();const ticket=revision;
  connecting=true;refresh();
  try{await connect(ticket);}catch(error){if(ticket===revision)message(error.message);return;}
  finally{connecting=false;refresh();}
  if(ticket!==revision||!readSettings().enabled||!settings.token)return;
  message('');
  source=structuredClone(current);
  $('contribution-result').textContent='Loading screenshot locally...';dialog.showModal();refresh();
  try{
   const loaded=new Image();loaded.src=current.url;await loaded.decode();
   if(ticket!==revision)return;
   if(loaded.naturalWidth*loaded.naturalHeight>16000000)throw Error('Crop the source image to fewer than 16 million pixels before contributing.');
   // Both the selection surface and the exported PNG draw from the same masked pixels.
   image=document.createElement('canvas');
   image.width=loaded.naturalWidth;image.height=loaded.naturalHeight;
   const context=image.getContext('2d');
   context.drawImage(loaded,0,0);
   context.fillStyle='black';
   for(const {top,bottom} of current.redactionRows)context.fillRect(0,top,image.width,bottom-top);
   canvas.width=image.width;canvas.height=image.height;draw();
   // Reference values must be edited for this crop, never copied from another source.
   $('contribution-values').replaceChildren();
   for(const eye of ['OD','OS']){
    const group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=eye;group.append(legend);
    for(const key of ['al','k1','k2']){
     const label=document.createElement('label'),input=document.createElement('input');
     label.textContent=key==='al'?'AL (mm)':key.toUpperCase()+' (D)';input.inputMode='decimal';input.dataset.eye=eye;input.dataset.key=key;
     input.value=current.values?.[eye]?.[key]||'';input.oninput=()=>{if(staged)staged.requestId=crypto.randomUUID();};label.append(input);group.append(label);
    }
    $('contribution-values').append(group);
   }
   $('contribution-layout').value=current.layout||'Other';
   const notice=current.redactionRows.length?'Likely identifier rows have been blacked out.':'OCR found no recognizable identifier rows.';
   $('contribution-result').textContent=notice+' Select only the measurements. Check for missed names, dates, IDs and barcodes.';
  }catch(error){$('contribution-result').textContent=error.message;}
 };
 function draw(){
  if(!image)return;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  if(selection){ctx.strokeStyle='#e03d00';ctx.lineWidth=Math.max(2,image.width/300);ctx.strokeRect(selection.x,selection.y,selection.width,selection.height);}
 }
 function point(event){const r=canvas.getBoundingClientRect();return {x:Math.round(Math.max(0,Math.min(canvas.width,(event.clientX-r.left)*canvas.width/r.width))),y:Math.round(Math.max(0,Math.min(canvas.height,(event.clientY-r.top)*canvas.height/r.height)))};}
 canvas.onpointerdown=event=>{if(!image||sending)return;event.preventDefault();dragStart=point(event);selection=null;staged=null;preview.hidden=true;canvas.setPointerCapture(event.pointerId);refresh();};
 canvas.onpointermove=event=>{if(!dragStart||sending)return;const p=point(event);selection={x:Math.min(p.x,dragStart.x),y:Math.min(p.y,dragStart.y),width:Math.abs(p.x-dragStart.x),height:Math.abs(p.y-dragStart.y)};draw();};
 canvas.onpointerup=()=>{if(!dragStart)return;dragStart=null;prepare();};
 canvas.onpointercancel=()=>{dragStart=null;selection=null;staged=null;preview.hidden=true;draw();refresh();};
 function prepare(){
  staged=null;
  try{
   if(!selection||selection.width<8||selection.height<8)throw Error('Select a larger measurement crop.');
   const crop=document.createElement('canvas');crop.width=selection.width;crop.height=selection.height;
   crop.getContext('2d').drawImage(image,selection.x,selection.y,selection.width,selection.height,0,0,crop.width,crop.height);
   const data=crop.toDataURL('image/png'),base64=data.split(',')[1];
   if(base64.length>Math.ceil(2097152/3)*4)throw Error('Choose a smaller crop (maximum PNG size 2 MB).');
   staged={requestId:crypto.randomUUID(),image:{mime:'image/png',base64}};
   preview.src=data;preview.hidden=false;
   $('contribution-result').textContent='This preview is exactly what will be sent. Leave reference measurements blank when they are outside this crop.';
  }catch(error){preview.hidden=true;$('contribution-result').textContent=error.message;}
  refresh();
 }
 // Keyboard alternative to drawing a crop; coordinates are source-image pixels.
 $('contribution-apply-crop').onclick=()=>{
  if(!image||sending)return;
  const [x,y,width,height]=['x','y','width','height'].map(k=>Number($('contribution-'+k).value));
  if(![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<8||height<8||x+width>canvas.width||y+height>canvas.height){$('contribution-result').textContent='Enter crop coordinates within the source image.';return;}
  selection={x,y,width,height};draw();prepare();
 };
 $('contribution-layout').onchange=()=>{if(staged)staged.requestId=crypto.randomUUID();};
 $('contribution-close').onclick=()=>{if(!sending){discard();dialog.close();refresh();}};
 dialog.addEventListener('cancel',event=>{if(sending)event.preventDefault();else{discard();refresh();}});
 $('contribution-send').onclick=async()=>{
  if(!staged||sending||!settings.enabled)return;
  const saved=readSettings();
  if(!saved.enabled||saved.token!==settings.token){settings=saved;invalidate();message('Contribution settings changed. Open the crop again.');return;}
  const values={OD:{},OS:{}};
  for(const input of $('contribution-values').querySelectorAll('input')){
   const v=input.value.trim(),range=input.dataset.key==='al'?[15,40]:[25,65];
   if(v&&(!/^\d{1,2}(?:\.\d{1,2})?$/.test(v)||Number(v)<range[0]||Number(v)>range[1])){$('contribution-result').textContent='Check the reference AL/K values, or leave them blank.';return;}
   if(v)values[input.dataset.eye][input.dataset.key]=v;
  }
  const request={...staged,token:settings.token,attested:true,layout:$('contribution-layout').value,values};
  sending=true;dialog.querySelectorAll('input,select,button').forEach(el=>el.disabled=true);refresh();
  $('contribution-result').textContent='Sending reviewed crop...';
  try{
   if(!await chrome.permissions.contains({origins}))throw Error('Google connection permission is missing. Turn contributions off and enable them again.');
   if(!readSettings().enabled||readSettings().token!==request.token)throw Error('Contribution settings changed. Upload canceled.');
   const receipt=await upload(request,AbortSignal.timeout(45000));
   $('contribution-result').textContent='Saved. Receipt: '+receipt;message('Last contribution saved. Receipt: '+receipt);discard();
  }catch(error){$('contribution-result').textContent=error.name==='TimeoutError'?'No receipt yet. Retry this same crop; duplicate uploads are prevented.':error.message;}
  finally{sending=false;dialog.querySelectorAll('input,select,button').forEach(el=>el.disabled=false);refresh();}
 };

 refresh();return {refresh,invalidate,beforeImport,onImport,isOpen:()=>dialog.open||setup.open||connecting};
}
