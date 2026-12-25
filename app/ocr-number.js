import {fields} from './model.js';
export function validReading(key,value){
 const range=fields[key];
 return Boolean(range&&/^\d+\.\d{1,2}$/.test(value)&&Number(value)>=range[2]&&Number(value)<=range[3]);
}
// Agreement is evidence, not a calibrated confidence score. Never repair decimals.
export function chooseReading(key,readings){
 const valid=readings.filter(value=>validReading(key,value)),votes=new Map();
 for(const value of valid){const n=String(Number(value));votes.set(n,(votes.get(n)||0)+1);}
 const ranked=[...votes].sort((a,b)=>b[1]-a[1]);
 const candidates=ranked.map(([value])=>value);
 const winner=ranked[0];
 const agreed=winner&&winner[1]>=2&&winner[1]>valid.length/2;
 const value=agreed?valid.filter(v=>Number(v)===Number(winner[0])).sort((a,b)=>b.length-a.length)[0]:'';
 return {value,candidates,agreement:agreed?'agreement':'uncertain'};
}
export async function readNumberCrop(worker,bitmap,region,key,initial='',layout=''){
 const readings=validReading(key,initial)?[initial]:[];
 const crop=document.createElement('canvas'),ctx=crop.getContext('2d');
 await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.'});
 async function pass(scale,threshold,smooth=true,width=region.width){
  crop.width=Math.ceil(width*scale)+40;crop.height=Math.ceil(region.height*scale)+40;
  ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.imageSmoothingEnabled=smooth;
  ctx.drawImage(bitmap,region.x,region.y,width,region.height,20,20,width*scale,region.height*scale);
  if(threshold){const pixels=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<threshold?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}ctx.putImageData(pixels,0,0);}
  let reading=(await worker.recognize(crop)).data.text.trim();
  if(layout==='modern'&&['k1','k2'].includes(key)&&/^\d{2}\.\d{2}0$/.test(reading))reading=reading.slice(0,-1);
  readings.push(reading);
 }
 // A missing decimal and final digit can leave a three-digit K bounding
 // box. Check a wider crop at two scales, preserving the row's prefix.
 if(layout==='modern'&&['k1','k2'].includes(key)&&/^\d{3}$/.test(initial)){
  const width=region.width*1.25;
  const votes=[];
  for(const scale of [5,7]){
   const start=readings.length;
   for(const threshold of [0,150,175,200,225])await pass(scale,threshold,true,width);
   votes.push(chooseReading(key,readings.slice(start)).value);
  }
  const result=chooseReading(key,readings);
  if(!/^\d{2}\.\d{2}$/.test(result.value)||!result.value.replace('.','').startsWith(initial)||
     !votes.every(value=>value===result.value)){
   result.value='';
   result.agreement='uncertain';
  }
  return {...result,region:{...region,width},readings};
 }
 // Thresholding small Lenstar digits can close the loop of a 6. When
 // the row lost its decimal, keep the grayscale detail at several scales.
 const lostDecimal=layout==='lenstar'&&['k1','k2'].includes(key)&&/^\d{4}$/.test(initial);
 if(lostDecimal){
  for(const scale of [5,10,12,14])await pass(scale,0);
 }else{
  for(const threshold of [0,175,200,225])await pass(5,threshold);
 }
 const firstCropReadings=readings.slice(-4).filter(v=>validReading(key,v));
 // Retry only fields with missing/competing readings, at a second scale.
 let result=chooseReading(key,readings);
 if(!result.value||result.candidates.length>1||readings.filter(v=>validReading(key,v)).length<3){
  const start=readings.length;
  for(const threshold of [0,175])await pass(7,threshold);
  const secondScale=readings.slice(start).filter(v=>validReading(key,v));
  result=chooseReading(key,readings);
  // A majority at one scale must not overrule a contradictory second scale.
  if(result.value&&secondScale.length&&!secondScale.some(v=>Number(v)===Number(result.value)))result={...result,value:'',agreement:'uncertain'};
  if(layout==='lenstar'&&key==='al'&&validReading(key,initial)&&!firstCropReadings.length&&!secondScale.length){
   // Confirm a faint decimal at higher resolution against the labeled AL row.
   const start=readings.length;
   for(const scale of [12,14]){
    for(const threshold of [0,205,210])await pass(scale,threshold);
   }
   const confirmed=chooseReading(key,readings.slice(start));
   if(confirmed.candidates.length===1&&Number(confirmed.value)===Number(initial))result=confirmed;
   else result={...result,candidates:[...new Set([...result.candidates,...confirmed.candidates])]};
  }else if(!result.value&&!secondScale.length){
   for(const threshold of [0,175])await pass(5,threshold,false);
   result=chooseReading(key,readings);
  }
 }
 // Sparse axial-length reads can repeat a mistaken final digit when every
 // pass uses the same tight box. Require agreement from a wider crop too.
 if(layout==='modern'&&key==='al'&&result.value&&firstCropReadings.length<2){
  const start=readings.length;
  for(const threshold of [0,175,200,225])await pass(6,threshold,true,region.width*1.15);
  const wider=chooseReading(key,readings.slice(start));
  if(!wider.value||Number(wider.value)!==Number(result.value)){
   result={...result,value:'',agreement:'uncertain',candidates:[...new Set([...result.candidates,...wider.candidates])]};
  }
 }
 // On modern IOLMaster reports the D unit can merge with the digits as a fifth zero.
 // Crop one character off the right edge. Require two actual decimal readings
 // matching all four digits from the labeled row before using a tighter crop.
 if(!result.value&&layout==='modern'&&['k1','k2'].includes(key)&&/^\d{4}0$/.test(initial)){
  const start=readings.length;
  const width=region.width-Math.ceil(region.width/5);
  for(const [scale,threshold] of [[6,220],[8,220],[4,0]]){
   await pass(scale,threshold,true,width);
   const tight=chooseReading(key,readings.slice(start));
   if(tight.value&&tight.value.replace('.','')===initial.slice(0,4)&&
      readings.every(v=>!validReading(key,v)||Number(v)===Number(tight.value))){
    result=tight;
    break;
   }
  }
 }
 // A recovered decimal must preserve every digit of the labeled row.
 if(lostDecimal&&result.value&&result.value.replace('.','')!==initial){
  result={...result,value:'',agreement:'uncertain'};
 }
 // Keep printed precision when the full-row reading agrees numerically.
 if(result.value&&validReading(key,initial)&&Number(initial)===Number(result.value)&&initial.length>result.value.length)result.value=initial;
 if(result.value&&validReading(key,initial)&&Number(initial)!==Number(result.value)){result={...result,value:'',candidates:[...new Set([...result.candidates,String(Number(initial))])],agreement:'uncertain'};}
 return {...result,region,readings};
}
