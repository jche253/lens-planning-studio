// Self-contained because Chrome serializes this function into an isolated world.
// No event dispatch, form submission, clicks, fetches, result reading, or provider code calls.
export function fillOfficialForm(p){
 if(location.origin!=='https://calc.apacrs.org'||!/^\/barrett_universal2105\/(?:Default\.aspx)?$/i.test(location.pathname))throw Error('Not the official Barrett Universal II form');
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
 values.PatientName=`REVIEW ${p.eye}`; // Required provider field; deliberately not patient identity.
 values.Aconstant=p.constant;
 for(const [key,base] of Object.entries(fields))values[base+(p.eye==='OS'?'0':'')]=p[key];
 model.value='Personal Constant';
 index0.checked=p.index==='1.3375';index1.checked=p.index==='1.332';
 for(const [key,value] of Object.entries(values))elements[key].value=value;
 if(Object.entries(values).some(([key,value])=>elements[key].value!==value)||model.value!=='Personal Constant'||index0.checked!==(p.index==='1.3375')||index1.checked!==(p.index==='1.332')){
  for(const el of Object.values(elements))el.value='';
  throw Error('Autofill verification failed. Inputs cleared; do not calculate.');
 }
 const banner=document.createElement('section');banner.id='lens-autofill-review';banner.setAttribute('role','status');
 banner.style.cssText='padding:16px;background:#fff4c2;color:#172c38;border:2px solid #a36b00;font:16px system-ui;position:relative;z-index:10000';
 banner.textContent=`Review before Calculate: ${p.eye} · ${p.lens} · A-constant ${p.constant} · target ${p.target} D · K index ${p.index}. One scenario transferred; the other eye is blank. Personal Constant is selected; confirm the exact lens and constant. Patient name is a placeholder. Check every input against your source. Calculate has NOT been clicked. Later changes in your app do not update this tab.`;
 document.body.prepend(banner);
 return {ok:true};
}
