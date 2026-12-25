import {readNumberCrop,validReading} from './ocr-number.js';
// Read labeled cells in the compact IOLMaster and Lenstar layouts.
export async function readAlternateLayout(worker,canvas,bitmap,words,scale,pair,type,targets){
 const split=Math.round(((pair[0].bbox.x0+pair[0].bbox.x1)+(pair[1].bbox.x0+pair[1].bbox.x1))/4),columns=[];
 for(const [index,eye]of ['OD','OS'].entries()){
  if(targets&&!targets.has(eye))continue;
  const left=pair[index].bbox.x0<split?0:split,width=left===0?split:canvas.width-split;
  const top=Math.max(0,pair[index].bbox.y1);
  const endWords=words.filter(w=>w.bbox.y0>top&&((type==='lenstar'&&/^Target/i.test(w.text))||(type==='compact'&&/^Alcon$/i.test(w.text))||(type==='modern'&&/^CALCULATION$/i.test(w.text))));
  const bottom=endWords.length?Math.min(...endWords.map(w=>w.bbox.y0))+(type==='lenstar'?22*scale:-2*scale):canvas.height;
  await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
  const {data}=await worker.recognize(canvas,{rectangle:{left,top,width,height:bottom-top}},{text:true,blocks:true});
  const rows=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
  // Compact reports place standard K in a second subcolumn. Reading the
  // entire eye can lose the K prefix beside SE/SD; reread that subcolumn
  // with its labels intact instead of guessing from a bare 1 or a TK row.
  if(type==='compact'&&['K1','K2'].some(label=>!rows.some(row=>row.words.some(w=>new RegExp('^'+label+'(?=[:.\\s]|$)','i').test(w.text))))){
   const inset=Math.floor(width*.55);
   const contrast=document.createElement('canvas');contrast.width=canvas.width;contrast.height=canvas.height;
   const context=contrast.getContext('2d');context.drawImage(canvas,0,0);
   const pixels=context.getImageData(0,0,contrast.width,contrast.height);
   for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<225?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}context.putImageData(pixels,0,0);
   const reread=await worker.recognize(contrast,{rectangle:{left:left+inset,top,width:width-inset,height:bottom-top}},{text:true,blocks:true});
   const kRows=(reread.data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
   for(const label of ['K1','K2']){
    const explicit=new RegExp('^'+label+'(?=[:.\\s]|$)','i');
    if(!rows.some(row=>row.words.some(w=>explicit.test(w.text)))){
     rows.unshift(...kRows.filter(row=>row.words.some(w=>explicit.test(w.text))));
    }
   }
  }

  // On small IOLMaster scans K1 can look like Ki. Require the matching
  // K2 label below it in the same column, keeping TK and averages separate.
  if(type==='modern'){
   const steep=rows.find(row=>/^K2$/i.test(row.words[0]?.text))?.words[0];
   if(steep){
    for(const row of rows){
     const flat=row.words[0];
     if(!/^K[il]$/i.test(flat?.text))continue;
     const gap=steep.bbox.y0-flat.bbox.y0;
     if(gap>0&&gap<25*scale&&Math.abs(steep.bbox.x0-flat.bbox.x0)<6*scale)flat.text='K1';
    }
   }
  }
  const required=type==='lenstar'&&rows.some(r=>r.words.some(w=>/^\s*R[12](?=\[|$)/i.test(w.text)))?['AL','R1','R2']:['AL','K1','K2'];
  const hasLabel=(row,label)=>row.words.some(w=>new RegExp('^\\s*'+label+'(?=[.:\\[\\s]|$)','i').test(w.text));
  const missing=required.filter(label=>!rows.some(row=>hasLabel(row,label)));
  if(missing.length){
   const retry=document.createElement('canvas');retry.width=canvas.width;retry.height=canvas.height;
   const ctx=retry.getContext('2d');ctx.drawImage(canvas,0,0);const pixels=ctx.getImageData(0,0,retry.width,retry.height);
   for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<175?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}ctx.putImageData(pixels,0,0);
   await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
   const result=await worker.recognize(retry,{rectangle:{left,top,width,height:bottom-top}},{text:true,blocks:true});
   const retryRows=(result.data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
   for(const label of missing)rows.push(...retryRows.filter(row=>hasLabel(row,label)));
  }

  const cells={};
  for(const [label,key]of [['AL','al'],['ACD','acd'],['LT','lt'],['WTW','wtw'],['K1','k1'],['K2','k2']]){
   if(targets&&!targets.get(eye).has(key))continue;
   // Tesseract may retain leading spaces in labels and read the radius decimal
   // as a space. Keep the radius separate from diopters; reread the numeric crop.
   const radius=type==='lenstar'&&['k1','k2'].includes(key)&&rows.some(r=>r.words.some(w=>/^\s*R[12](?=\[|$)/i.test(w.text)));
   const labelPattern=radius?(key==='k1'?'R1':'R2'):key==='wtw'?'(?:WTW|WIW|WW)':key==='k2'?'(?:K2|kz|x2|2)':type==='compact'&&key==='k1'?'(?:K1|[x«]1)':label;
   const pattern=new RegExp('^\\s*'+labelPattern+'(?=[.:()\\[\\s\\d]|$)','i');
   const k1=rows.flatMap(l=>l.words).find(w=>/^K1[:\[]/i.test(w.text));
   const isLabel=w=>pattern.test(w.text)&&(radius||key!=='k2'||/^K2/i.test(w.text)||k1&&Math.abs(w.bbox.x0-k1.bbox.x0)<6*scale&&w.bbox.y0>k1.bbox.y0&&w.bbox.y0-k1.bbox.y0<25*scale);
   const row=rows.find(l=>l.words.some(w=>isLabel(w)&&(!/^[x«]1/i.test(w.text)||l.words.some(token=>/^SE[:.]?$/i.test(token.text)))));if(!row)continue;
   const start=row.words.findIndex(isLabel);
   // Limit to the labeled cell, before the next unit/measurement or standard deviation.
   let joined=row.words.slice(start).map(w=>w.text).join(' ');
   if(type==='modern')joined=joined.replace(/^(K[12]\s+\d{2}),(\d{2})\b/i,'$1.$2');
   const re=type==='lenstar'?new RegExp('^\\s*'+labelPattern+'\\s*\\(?\\[[^\\]\\)[0-9]+[\\]\\)\\[]\\s*'+(radius?'\\d[.\\s]\\d{2}\\s*/?\\s*':'')+'(\\d+(?:\\.\\d+)?)','i'):new RegExp('^\\s*'+labelPattern+'\\s*[.:]?\\s*(\\d+(?:\\.\\d+)?)','i');
   let match=joined.match(re);
   // In a small R1/R2 row the radius, slash and diopters can collapse
   // into seven digits. Use the suffix only to locate the numeric crop.
   if(!match&&radius){
    match=joined.match(/^\s*R[12]\s*\[mm[^\d\]]*D[^\d\]]*\]\s*\d{3}(\d{4})(?=\s*@|\s*$)/i);
   }
   if(!match)continue;
   const begin=match[0].length-match[1].length,end=match[0].length;
   let offset=0,chosen=[];
   for(const word of row.words.slice(start)){
    const chars=word.symbols||[];let pos=offset;
    for(const symbol of chars){if(pos>=begin&&pos<end)chosen.push(symbol.bbox);pos+=symbol.text.length;}
    offset+=word.text.length+1;
   }
   if(['al','k1','k2'].includes(key)){
   let result={value:'',region:null,candidates:validReading(key,match[1])?[match[1]]:[],agreement:'uncertain'};
   if(chosen.length){
    const x=Math.min(...chosen.map(b=>b.x0))/scale-1,y=Math.min(...chosen.map(b=>b.y0))/scale-2;
    const width=(Math.max(...chosen.map(b=>b.x1))/scale-x)+1,height=(Math.max(...chosen.map(b=>b.y1))/scale-y)+2;
    result=await readNumberCrop(worker,bitmap,{x,y,width,height},key,match[1],type);
    // The unit D can be recognized as a fifth zero. Keep it outside the
    // automatic digit crop even if the recognition pass used the whole box.
    if(type==='modern'&&key!=='al'&&/^\d{4}0$/.test(match[1])&&chosen.length===5){
     result.digitRegion={x,y,width:chosen[3].x1/scale-x+1,height};
    }
    if(type==='lenstar'&&!radius&&key!=='al'&&joined.slice(end).trimStart().startsWith('/')){
     // Remove the right padding next to the slash in a D/mm pair.
     result.digitRegion={x,y,width:width-1.5,height};
    }
   }
   cells[key]={...result,originalLine:joined};
   }else{
   let value=match[1],region=null;
   const candidates=new Set();
   let selected=false;
   if(chosen.length){
    const x=Math.min(...chosen.map(b=>b.x0))/scale-1,y=Math.min(...chosen.map(b=>b.y0))/scale-2;
    const w=(Math.max(...chosen.map(b=>b.x1))/scale-x)+1,h=(Math.max(...chosen.map(b=>b.y1))/scale-y)+2;
    region={x,y,width:w,height:h};
    const crop=document.createElement('canvas');crop.width=Math.ceil(w*5)+40;crop.height=Math.ceil(h*5)+40;const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,x,y,w,h,20,20,w*5,h*5);
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.'});
    const thresholds=type==='lenstar'&&key==='wtw'?[0,150,175,200,225]:radius?[0,150,175,200,225]:type==='modern'?[0,175,200,225]:type==='compact'&&['al','lt'].includes(key)?[0,175,200,225]:[200,225];
    for(const threshold of thresholds){
     ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(bitmap,x,y,w,h,20,20,w*5,h*5);const pixels=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<threshold?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}if(threshold)ctx.putImageData(pixels,0,0);
     let candidate=(await worker.recognize(crop)).data.text.trim();
     if(type==='modern'&&['k1','k2'].includes(key)&&/^\d{2}\.\d{2}0$/.test(candidate))candidate=candidate.slice(0,-1);
     if(/^\d+\.\d{1,2}$/.test(candidate)&&!(key==='wtw'&&Number(candidate)<8)&&!(['k1','k2'].includes(key)&&Number(candidate)<25)){
      candidates.add(String(Number(candidate)));
      if(!selected){
       if(!(type==='lenstar'&&/\.\d{2}$/.test(value)&&/\.\d$/.test(candidate)))value=candidate;
       selected=true;
      }
     }
    }
   }
   if(/^\d+\.\d{1,2}$/.test(value))candidates.add(String(Number(value)));
   cells[key]={value,region,originalLine:joined,candidates:[...candidates]};
   }
  }
  columns.push({eye,text:data.text,cells,header:eye,layout:type});
 }
 return columns;
}
