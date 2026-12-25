import {createLocalOcrWorker} from '../../app/source-reader.js';

const keys=['al','k1','k2'];
const eyes=['OD','OS'];
const layouts=new Map([['modern','IOLMaster'],['compact','IOLMaster'],['biometric','IOLMaster'],['lenstar','Lenstar']]);

// Work only with the current import's OCR boxes. Form edits, retained eyes,
// retry-only values and free-text matches don't supply automatic crops.
function measurements(read){
 if(read.barrettInputs)return {layout:'Barrett form',cells:read.measurementCells||[]};
 if(read.columns?.length!==2)return null;
 const layout=layouts.get(read.columns[0].layout||'biometric');
 if(!layout||read.columns.some(c=>layouts.get(c.layout||'biometric')!==layout))return null;
 const cells=[];
 for(const {eye,cells:fields} of read.columns){
  for(const key of keys){
   const field=fields[key];
   if(field?.agreement!=='agreement'||field.candidates?.length!==1)continue;
   cells.push({eye,key,value:field.value,region:field.digitRegion||field.region});
  }
 }
 return {layout,cells};
}

// Keep only isolated ink for a single decimal number. Reject extra symbols,
// joined glyphs, clipped boxes and anything touching a masked row.
function isolateNumber(bitmap,{region,value,key},redactions,threshold){
 if(!region||!/^\d{2}\.\d{1,2}$/.test(value))return null;
 const [min,max]=key==='al'?[15,40]:[25,65];
 if(Number(value)<min||Number(value)>max)return null;
 const {x,y,width,height}=region;
 if(![x,y,width,height].every(Number.isFinite)||x<0||y<0||width<8||height<5||
    width>192||height>64||width>bitmap.width/4||height>bitmap.height/6||
    x+width>bitmap.width||y+height>bitmap.height)return null;
 if(redactions.some(({top,bottom})=>!Number.isFinite(top)||!Number.isFinite(bottom)||
    (y<bottom&&y+height>top)))return null;
 const tile=document.createElement('canvas');
 const zoom=Math.min(5,160/width,56/height);
 tile.width=Math.round(width*zoom);
 tile.height=Math.round(height*zoom);
 const ctx=tile.getContext('2d');
 ctx.fillStyle='white';
 ctx.fillRect(0,0,tile.width,tile.height);
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(bitmap,x,y,width,height,0,0,tile.width,tile.height);
 const pixels=ctx.getImageData(0,0,tile.width,tile.height);
 const runs=[];
 let run;
 for(let col=0;col<tile.width;col++){
  let low=tile.height,high=-1;
  for(let row=0;row<tile.height;row++){
   const i=4*(row*tile.width+col);
   const ink=pixels.data[i]+pixels.data[i+1]+pixels.data[i+2]<3*threshold;
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=ink?0:255;
   if(!ink)continue;
   if(!row||!col||row===tile.height-1||col===tile.width-1)return null;
   low=Math.min(low,row);
   high=row;
  }
  if(high<0){run=null;continue;}
  if(!run){
   run={top:low,bottom:high,left:col,right:col};
   runs.push(run);
  }
  run.top=Math.min(run.top,low);
  run.bottom=Math.max(run.bottom,high);
  run.right=col;
 }
 if(runs.length!==value.length)return null;
 const top=Math.min(...runs.map(r=>r.top)),bottom=Math.max(...runs.map(r=>r.bottom));
 const h=bottom-top+1;
 if(h<5)return null;
 for(const [i,r] of runs.entries()){
  const w=r.right-r.left+1;
  if(i===2){
   if(w>h*.4||r.top<top+h*.55)return null;
  }else if(w>h||r.top>top+h*.25||r.bottom<bottom-h*.25)return null;
 }
 ctx.putImageData(pixels,0,0);
 return tile;
}

export async function prepareAutomaticCrop(file,read,signal){
 const report=measurements(read);
 if(!report?.cells.length||!Array.isArray(read.redactionRows))return null;
 const bitmap=await createImageBitmap(file);
 let worker;
 try{
  if(bitmap.width*bitmap.height>16000000)return null;
  const redactions=read.redactionRows.filter(row=>report.layout!=='Lenstar'||row.pairedOnly!==true);
  const sheet=document.createElement('canvas');
  sheet.width=480;
  sheet.height=256;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.font='16px sans-serif';
  ctx.fillStyle='black';
  ctx.fillText('Automatic OCR samples',16,22);
  const values={OD:{},OS:{}};
  let count=0;
  for(const cell of report.cells){
   signal.throwIfAborted();
   const {eye,key,value}=cell;
   if(!eyes.includes(eye)||!keys.includes(key)||values[eye][key])continue;
   let tile;
   for(const threshold of [135,105,165,195,215]){
    tile=isolateNumber(bitmap,cell,redactions,threshold);
    if(tile)break;
   }
   if(!tile)continue;
   if(!worker){
    worker=await createLocalOcrWorker();
    // Do not force arbitrary text into a numeric character whitelist.
    await worker.setParameters({tessedit_pageseg_mode:'7'});
   }
   const check=document.createElement('canvas');
   check.width=tile.width+32;
   check.height=tile.height+32;
   const verify=check.getContext('2d');
   verify.fillStyle='white';
   verify.fillRect(0,0,check.width,check.height);
   verify.drawImage(tile,16,16);
   const {data}=await worker.recognize(check);
   if(data.text.trim()!==value||data.confidence<80||!Number.isFinite(data.confidence))continue;
   const left=eyes.indexOf(eye)*240+8,top=keys.indexOf(key)*72+34;
   ctx.fillText(eye+' '+key.toUpperCase(),left,top+18);
   ctx.drawImage(tile,left+66,top);
   values[eye][key]=value;
   count++;
  }
  if(!count)return null;
  const base64=sheet.toDataURL('image/png').split(',')[1];
  return {requestId:crypto.randomUUID(),layout:report.layout,values,image:{mime:'image/png',base64}};
 }finally{
  bitmap.close();
  if(worker)await worker.terminate();
 }
}
