import {readNumberCrop} from './ocr-number.js';
import {readBarrettScreenshot} from './barrett-screenshot.js';
import {readAlternateLayout} from './alternate-layout.js';
import {createWorker} from 'tesseract.js';

export function createLocalOcrWorker(){
 return createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false});
}

export async function readImage(blob,{width=1950,smooth=true,targets,threshold=200}={}){
 const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');
 // Keep retry renderings distinct even if the original already exceeds the target width.
 const scale=targets?Math.min(4/1950,1/bitmap.width)*width:Math.min(4,Math.max(1,width/bitmap.width));
 canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 canvas.getContext('2d').imageSmoothingEnabled=smooth;
 canvas.getContext('2d').imageSmoothingQuality='high';canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 const worker=await createLocalOcrWorker();
 try{
  const {data}=await worker.recognize(canvas,{}, {text:true,blocks:true});
  // Mask entire rows because OCR can separate a form label from its value.
  const lines=(data.blocks||[]).flatMap(block=>block.paragraphs.flatMap(paragraph=>paragraph.lines));
  const identifierLabel=/\b(?:patient|surname|first name|last name|date of birth|birth date|DOB|MRN|medical record|physician|surgeon|doctor name|address|telephone|phone|fax|e-?mail)\b|\b[I1]D\s*[:#]?\s*[A-Z]*\d/i;
  const dateOrContact=/\b(?:\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/i;
  const redactionRows=[];
  const scaleY=canvas.height/bitmap.height;
  for(const line of lines){
   if(!identifierLabel.test(line.text)&&!dateOrContact.test(line.text))continue;
   const top=Math.max(0,Math.floor(line.bbox.y0/scaleY)-4);
   const bottom=Math.min(bitmap.height,Math.ceil(line.bbox.y1/scaleY)+4);
   // Lenstar's paired K/radius cells can match the date detector (e.g.
   // 45.22/7.46). Keep masking the entire row in manual previews.
   const withoutPairs=line.text.replace(/\b[KR][12]?\s*\[[^\]\d\n]{1,14}\]\s*(?:[4-9]\.\d{2}\/[2-6]\d\.\d{2}|[2-6]\d\.\d{2}\/[4-9]\.\d{2})\b/gi,' ');
   const pairedOnly=withoutPairs!==line.text&&!identifierLabel.test(line.text)&&!dateOrContact.test(withoutPairs);
   redactionRows.push({top,bottom,pairedOnly});
  }
  const barrett=await readBarrettScreenshot(worker,bitmap,data.text,threshold);if(barrett)return {...barrett,redactionRows:[...redactionRows,barrett.identityRow]};
  const words=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)));
  const findPair=(right,left)=>{for(const a of words.filter(w=>right.test(w.text)))for(const b of words.filter(w=>left.test(w.text)))if(Math.abs(a.bbox.y0-b.bbox.y0)<Math.max(a.bbox.y1-a.bbox.y0,b.bbox.y1-b.bbox.y0)*2&&Math.abs(a.bbox.x0-b.bbox.x0)>canvas.width*.35)return [a,b];};
  const pair=findPair(/^[O0]D$/i,/^[O0]S$/i)||findPair(/^right$/i,/^left$/i);
  let identityText;
  if(!targets&&pair&&Math.min(...pair.map(w=>w.bbox.y0))>50*scale){
   const cutoff=Math.max(1,Math.min(...pair.map(w=>w.bbox.y0))-8*scale);
   await worker.setParameters({tessedit_pageseg_mode:'6'});
   const identityRead=(await worker.recognize(canvas,{rectangle:{left:0,top:0,width:Math.round(canvas.width*.5),height:Math.round(cutoff)}},{text:true,blocks:true})).data;
   identityText=identityRead.text;
   const idLine=(identityRead.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).find(l=>/Patient\s+[I1]D/i.test(l.text));
   const idWord=idLine?.words.find(w=>/^[*\d]{5,30}$/.test(w.text));
   if(idWord&&idWord.text.includes('*')){
    const box=idWord.bbox,x=box.x0/scale-2,y=box.y0/scale-2,w=(box.x1-box.x0)/scale+4,h=(box.y1-box.y0)/scale+4;
    const crop=document.createElement('canvas');crop.width=Math.ceil(w*5)+40;crop.height=Math.ceil(h*5)+40;const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,x,y,w,h,20,20,w*5,h*5);
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789'});
    const numeric=(await worker.recognize(crop)).data.text.trim();if(/^\d{5,30}$/.test(numeric))identityText=identityText.replace(idWord.text,numeric);
   }
   await worker.setParameters({tessedit_pageseg_mode:'3',tessedit_char_whitelist:''});
  }
  const lenstar=(/Anterior\s+Co(?:rnea|rnes|mes)/i.test(data.text)&&/K1\s*\[D/i.test(data.text))||(/R1\s*\[mm/i.test(data.text)&&/R2\s*\[mm/i.test(data.text)&&/WTW/i.test(data.text));
  const compact=/LVC\s+m[oa]de/i.test(data.text)&&/Target\s*ref/i.test(data.text)&&/K1:/i.test(data.text);
  const modern=/BIOMETRIC\s+VALUES/i.test(data.text)&&/Avg\.?\s*K/i.test(data.text);
  if(pair&&(lenstar||compact||modern)){
   // Known biometer reports put demographics above the two eye headings.
   const headerBottom=Math.floor(Math.min(...pair.map(word=>word.bbox.y0))/scaleY);
   if(headerBottom>0)redactionRows.push({top:0,bottom:headerBottom});
   return {redactionRows,text:data.text,identityText,columns:await readAlternateLayout(worker,canvas,bitmap,words,scale,pair,lenstar?'lenstar':modern?'modern':'compact',targets)};}
  if(!pair||!/BIOMETRIC\s+VALUES/i.test(data.text))return {redactionRows,text:targets?data.text:(await worker.recognize(blob)).data.text};
  const [od,os]=pair;
  const split=Math.round(((od.bbox.x0+od.bbox.x1)/2+(os.bbox.x0+os.bbox.x1)/2)/2);
  const tableTop=Math.max(0,Math.min(od.bbox.y0,os.bbox.y0)-5*scale);
  const k2rows=words.filter(w=>/^K2$/i.test(w.text)&&w.bbox.y0>tableTop).sort((a,b)=>a.bbox.y0-b.bbox.y0).slice(0,2);
  const tableBottom=k2rows.length===2?Math.min(canvas.height,Math.max(...k2rows.map(w=>w.bbox.y1))+6*scale):canvas.height;
  await worker.setParameters({tessedit_pageseg_mode:'6'});
  const columns=[];
  for(const [eye,header]of [['OD',od],['OS',os]]){
   if(targets&&!targets.has(eye))continue;
   const left=header.bbox.x0<split?0:split,width=header.bbox.x0<split?split:canvas.width-split;
   const result=await worker.recognize(canvas,{rectangle:{left,top:tableTop,width,height:tableBottom-tableTop}});
   const columnWords=words.filter(w=>w.bbox.x0>=left&&w.bbox.x1<=left+width);
   const al=columnWords.find(w=>w.text==='AL');
   const sameRow=(a,b)=>Math.abs((a.bbox.y0+a.bbox.y1-b.bbox.y0-b.bbox.y1)/2)<12*scale/3;
   const anchor=al&&columnWords.filter(w=>sameRow(w,al)&&w.bbox.x0>al.bbox.x1&&/^\d+\.\d+$/.test(w.text)).sort((a,b)=>a.bbox.x0-b.bbox.x0)[0];
   const cells={};
   if(anchor){
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.'});
    for(const [label,key]of [['AL','al'],['ACD','acd'],['LT','lt'],['K1','k1'],['K2','k2'],['WTW','wtw']]){
     if(targets&&!targets.get(eye).has(key))continue;
     const row=columnWords.find(w=>w.text===label&&(key==='wtw'||Math.abs(w.bbox.x0-al.bbox.x0)<15*scale));
     const number=row&&(key==='wtw'?columnWords.filter(w=>sameRow(w,row)&&w.bbox.x0>row.bbox.x1&&/\d/.test(w.text)).sort((a,b)=>a.bbox.x0-b.bbox.x0)[0]:columnWords.find(w=>sameRow(w,row)&&Math.abs(w.bbox.x0-anchor.bbox.x0)<12*scale));
     if(!number)continue;
     const box={x:((key==='wtw'?number:anchor).bbox.x0/scale)-1,y:(number.bbox.y0/scale)-2.5,width:(anchor.bbox.x1-anchor.bbox.x0)/scale*(key==='wtw'?.8:1)+4,height:(number.bbox.y1-number.bbox.y0)/scale+5};
     if(['al','k1','k2'].includes(key))cells[key]=await readNumberCrop(worker,bitmap,box,key,number.text);
     else{
     const crop=document.createElement('canvas');crop.width=Math.ceil(box.width*5)+40;crop.height=Math.ceil(box.height*5)+40;
     const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,box.x,box.y,box.width,box.height,20,20,box.width*5,box.height*5);
     const pixels=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<200?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}ctx.putImageData(pixels,0,0);
     let value=(await worker.recognize(crop)).data.text.trim();
     if(!/^\d+\.\d{1,2}$/.test(value)){
      ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(bitmap,box.x,box.y,box.width,box.height,20,20,box.width*5,box.height*5);
      const retry=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<retry.data.length;i+=4){const v=retry.data[i]<225?0:255;retry.data[i]=retry.data[i+1]=retry.data[i+2]=v;}ctx.putImageData(retry,0,0);
      value=(await worker.recognize(crop)).data.text.trim();
     }
     cells[key]={value,region:box};
     }
    }
    await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
    const readWTW=t=>t.match(/\bWTW\s+(\d+\.\d+)\s*mm\b/i)?.[1];
    let wtw=readWTW(result.data.text);
    if(!targets&&!wtw){
     const alternate=document.createElement('canvas'),factor=Math.min(4,2400/bitmap.width);alternate.width=Math.round(bitmap.width*factor);alternate.height=Math.round(bitmap.height*factor);
     alternate.getContext('2d').imageSmoothingEnabled=false;alternate.getContext('2d').drawImage(bitmap,0,0,alternate.width,alternate.height);
     const edge=Math.round(split/canvas.width*alternate.width),isLeft=left===0;
     const altTop=Math.floor(tableTop/canvas.height*alternate.height),altBottom=Math.ceil(tableBottom/canvas.height*alternate.height);
     const alt=await worker.recognize(alternate,{rectangle:{left:isLeft?0:edge,top:altTop,width:isLeft?edge:alternate.width-edge,height:altBottom-altTop}});
     wtw=readWTW(alt.data.text);
    }
    if(wtw)cells.wtw={value:wtw,region:{left,top:0,width,height:canvas.height}};
   }
   columns.push({eye,text:result.data.text,cells,region:{left,top:0,width,height:canvas.height},header:header.text});
  }
  return {redactionRows,text:data.text,identityText,columns};
 }finally{bitmap.close();await worker.terminate();}
}
