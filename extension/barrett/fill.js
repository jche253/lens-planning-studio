// Self-contained because Chrome serializes this function into an isolated world.
// Optional Calculate is enabled only by the explicit app request.
export function fillOfficialForm(p,calculate=false,identity={},labelTab=false){
 if(location.origin!=='https://calc.apacrs.org'||!/^\/barrett_universal2105\/(?:Default\.aspx)?$/i.test(location.pathname))throw Error('Not the official Barrett Universal II form');
 const eyes=p.eye==='OU'?p.eyes:[p],shared=eyes[0];
 const fields={al:'Axlength',k1:'MeasuredK1',k2:'MeasuredK2',acd:'OpticalACD',target:'Refraction',lt:'LensThickness',wtw:'WTW'};
 const get=id=>{const all=document.querySelectorAll(`[id="MainContent_${id}"]`);if(all.length!==1)throw Error('Official form changed or is not ready. No autofill performed.');return all[0];};
 const elements={};
 for(const base of [...Object.values(fields).flatMap(id=>[id,id+'0']),'DoctorName','PatientName','PatientNo','LensFactor','Aconstant']){
  const el=get(base);if(el.tagName!=='INPUT'||el.type!=='text'||el.disabled||el.readOnly)throw Error('Unexpected form field. No autofill performed.');elements[base]=el;
 }
 const model=get('IOLModel'),index0=get('RadioButtonList1_0'),index1=get('RadioButtonList1_1');
 if(model.tagName!=='SELECT'||model.disabled||!Array.from(model.options).some(o=>o.value==='Personal Constant')||index0.type!=='radio'||index1.type!=='radio'||index0.disabled||index1.disabled||index0.value!=='337.5'||index1.value!=='332'||get('Button1').value!=='Calculate')throw Error('Unexpected form controls. No autofill performed.');
 // Never overwrite a clinician's edits or a previously populated form.
 for(const [key,el] of Object.entries(elements)){if(el.value!==''&&!(key.startsWith('Refraction')&&el.value==='0'))throw Error('This form already contains data. Open a fresh form from the app.');}
 const values=Object.fromEntries(Object.keys(elements).map(key=>[key,key.startsWith('Refraction')?'0':'']));
 values.DoctorName=identity.surgeon||'';values.PatientName=identity.name||'';values.PatientNo=identity.id||'';
 values.Aconstant=shared.constant;
 for(const eye of eyes)for(const [key,base] of Object.entries(fields))values[base+(eye.eye==='OS'?'0':'')]=eye[key];
 model.value='Personal Constant';
 index0.checked=shared.index==='1.3375';index1.checked=shared.index==='1.332';
 for(const [key,value] of Object.entries(values))elements[key].value=value;
 for(const key of ['DoctorName','PatientName','PatientNo']){
  if(!values[key])continue;
  elements[key].dispatchEvent(new Event('input',{bubbles:true}));
  elements[key].dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(Object.entries(values).some(([key,value])=>elements[key].value!==value)||model.value!=='Personal Constant'||index0.checked!==(shared.index==='1.3375')||index1.checked!==(shared.index==='1.332')){
  for(const el of Object.values(elements))el.value='';
  throw Error('Autofill verification failed. Inputs cleared; do not calculate.');
 }
 if(labelTab)document.title=shared.lens+' - '+eyes.map(e=>e.eye+' '+e.target+' D').join(' / ')+' - Barrett';
 if(calculate){
  const button=get('Button1');
  if(button.disabled)throw Error('Calculate is unavailable. Review the official form.');
  // Let the injection return before the provider starts a navigation/postback.
  setTimeout(()=>button.click(),100);
 }
 return {ok:true,identityCount:[elements.DoctorName,elements.PatientName,elements.PatientNo].filter(el=>el.value!=='').length};
}

// Poll only for the visible result navigation, never extract calculation results.
export function openUniversalFormula(){
 if(location.origin!=='https://calc.apacrs.org'||!/^\/barrett_universal2105\/(?:Default\.aspx)?$/i.test(location.pathname))throw Error('Unexpected calculator location');
 const calculate=document.getElementById('MainContent_Button1');
 if(!calculate||calculate.value!=='View Formula')return {ready:false};
 const links=[...document.querySelectorAll('a')].filter(el=>el.textContent.trim()==='Universal Formula'&&el.getClientRects().length);
 if(links.length!==1)return {ready:false};
 const link=links[0];
 const href=link.getAttribute('href')||'';
 if(href&&!href.startsWith('#')&&!href.startsWith('javascript:'))return {ready:false};
 link.click();return {ready:true};
}
