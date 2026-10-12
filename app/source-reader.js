import {createWorker} from 'tesseract.js';

export async function readImage(blob){
 const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');
 const scale=Math.min(4,Math.max(1,1950/bitmap.width));
 canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 canvas.getContext('2d').imageSmoothingQuality='high';canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 const worker=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false});
 try{
  const {data}=await worker.recognize(canvas,{}, {text:true,blocks:true});
  const words=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)));
  const headers=words.filter(w=>/^(OD|OS|0D|0S)$/.test(w.text));
  const od=headers.find(w=>/^[O0]D$/.test(w.text)),os=headers.find(w=>/^[O0]S$/.test(w.text));
  if(!od||!os||Math.abs(od.bbox.y0-os.bbox.y0)>Math.max(od.bbox.y1-od.bbox.y0,os.bbox.y1-os.bbox.y0)*2||Math.abs(od.bbox.x0-os.bbox.x0)<canvas.width*.35||!/BIOMETRIC\s+VALUES/i.test(data.text))return {text:(await worker.recognize(blob)).data.text};
  const split=Math.round(((od.bbox.x0+od.bbox.x1)/2+(os.bbox.x0+os.bbox.x1)/2)/2);
  await worker.setParameters({tessedit_pageseg_mode:'6'});
  const columns=[];
  for(const [eye,header]of [['OD',od],['OS',os]]){
   const left=header.bbox.x0<split?0:split,width=header.bbox.x0<split?split:canvas.width-split;
   const result=await worker.recognize(canvas,{rectangle:{left,top:0,width,height:canvas.height}});
   const columnWords=words.filter(w=>w.bbox.x0>=left&&w.bbox.x1<=left+width);
   const al=columnWords.find(w=>w.text==='AL');
   const sameRow=(a,b)=>Math.abs((a.bbox.y0+a.bbox.y1-b.bbox.y0-b.bbox.y1)/2)<12*scale/3;
   const anchor=al&&columnWords.filter(w=>sameRow(w,al)&&w.bbox.x0>al.bbox.x1&&/^\d+\.\d+$/.test(w.text)).sort((a,b)=>a.bbox.x0-b.bbox.x0)[0];
   const cells={};
   if(anchor){
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.'});
    for(const [label,key]of [['AL','al'],['ACD','acd'],['LT','lt'],['K1','k1'],['K2','k2'],['WTW','wtw']]){
     const row=columnWords.find(w=>w.text===label&&(key==='wtw'||Math.abs(w.bbox.x0-al.bbox.x0)<15*scale));
     const number=row&&(key==='wtw'?columnWords.filter(w=>sameRow(w,row)&&w.bbox.x0>row.bbox.x1&&/\d/.test(w.text)).sort((a,b)=>a.bbox.x0-b.bbox.x0)[0]:columnWords.find(w=>sameRow(w,row)&&Math.abs(w.bbox.x0-anchor.bbox.x0)<12*scale));
     if(!number)continue;
     const box={x:((key==='wtw'?number:anchor).bbox.x0/scale)-1,y:(number.bbox.y0/scale)-2.5,width:(anchor.bbox.x1-anchor.bbox.x0)/scale*(key==='wtw'?.8:1)+4,height:(number.bbox.y1-number.bbox.y0)/scale+5};
     const crop=document.createElement('canvas');crop.width=Math.ceil(box.width*5)+40;crop.height=Math.ceil(box.height*5)+40;
     const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,box.x,box.y,box.width,box.height,20,20,box.width*5,box.height*5);
     const pixels=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<200?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}ctx.putImageData(pixels,0,0);
     let value=(await worker.recognize(crop)).data.text.trim();
     if(!/^\d+\.\d+$/.test(value)){
      ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(bitmap,box.x,box.y,box.width,box.height,20,20,box.width*5,box.height*5);
      const retry=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<retry.data.length;i+=4){const v=retry.data[i]<225?0:255;retry.data[i]=retry.data[i+1]=retry.data[i+2]=v;}ctx.putImageData(retry,0,0);
      value=(await worker.recognize(crop)).data.text.trim();
     }
     cells[key]={value,region:box};
    }
    await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
    const readWTW=t=>t.match(/\bWTW\s+(\d+\.\d+)\s*mm\b/i)?.[1];
    let wtw=readWTW(result.data.text);
    if(!wtw){
     const alternate=document.createElement('canvas'),factor=Math.min(4,2400/bitmap.width);alternate.width=Math.round(bitmap.width*factor);alternate.height=Math.round(bitmap.height*factor);
     alternate.getContext('2d').imageSmoothingEnabled=false;alternate.getContext('2d').drawImage(bitmap,0,0,alternate.width,alternate.height);
     const edge=Math.round(split/canvas.width*alternate.width),isLeft=left===0;
     const alt=await worker.recognize(alternate,{rectangle:{left:isLeft?0:edge,top:0,width:isLeft?edge:alternate.width-edge,height:alternate.height}});
     wtw=readWTW(alt.data.text);
    }
    if(wtw)cells.wtw={value:wtw,region:{left,top:0,width,height:canvas.height}};
   }
   columns.push({eye,text:result.data.text,cells,region:{left,top:0,width,height:canvas.height},header:header.text});
  }
  return {text:data.text,columns};
 }finally{bitmap.close();await worker.terminate();}
}
