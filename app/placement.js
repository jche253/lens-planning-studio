// Practice WTW table. Each lower bound starts a half-millimeter band.
export const lengths=[
 {min:11,model:'MTA2U0',length:12},
 {min:11.5,model:'MTA3U0',length:12.5},
 {min:12,model:'MTA4U0',length:13},
 {min:12.5,model:'MTA5U0',length:13.5},
 {min:13,model:'MTA6U0',length:14},
 {min:13.5,model:'MTA7U0',length:14.5}
];
export function ruleOf9s(baseline,inventory){if(!Number.isFinite(baseline)||baseline<0||!Number.isInteger(baseline*2)||!inventory.includes(baseline))throw Error('Baseline must be an available same-model nonnegative half-diopter power.');const adjustment=baseline<=9?0:baseline<=18?-.5:baseline<=27?-1:-1.5;const adjusted=baseline+adjustment;if(!inventory.includes(adjusted))throw Error('Adjusted power unavailable in verified model inventory; no automatic rounding.');return {baseline,adjustment,adjusted,predictedRefraction:null,method:'Rule of 9s approximation',source:'https://cataractcoach.com/2021/11/20/1293-compilation-video-sulcus-iol/'};}

export const autoAciol='Alcon ACIOL (size by WTW)';
export function tableSize(raw){
 const text=String(raw??'').trim();
 if(!/^\d+(?:\.\d+)?$/.test(text))return {status:'Enter WTW in mm.',options:[]};
 const value=Number(text);
 const row=lengths.find(r=>value>=r.min&&value<r.min+0.5);
 return row?{status:row.model+' ('+row.length.toFixed(1)+' mm) by practice WTW table.',options:[row]}:{status:'Outside the practice WTW table.',options:[]};
}
export function sizing(eye){
 if(!eye.wtwMethod||!eye.wtwAxis||!eye.fields.wtw.value)throw Error('Enter WTW, eye, source/method and measurement axis.');
 return tableSize(eye.fields.wtw.value);
}
export function mtaPickerSize(eyes){
 const models=[],notes=[];
 for(const [side,eye] of Object.entries(eyes)){
  if(!eye.enabled)continue;
  const wtw=eye.fields.wtw.value;
  const result=tableSize(wtw);
  notes.push(side+(result.options.length?' WTW '+wtw+' mm: ':' — ')+result.status);
  models.push(result.options[0]?.model);
 }
 if(models.length===2&&models.every(Boolean)&&models[0]!==models[1])notes.push('Different sizes for OD and OS. Select each model for a separate eye transfer.');
 return {model:models.length&&models[0]&&models.every(m=>m===models[0])?models[0]:null,notes};
}
