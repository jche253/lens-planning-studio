// Read labeled cells in the compact IOLMaster and Lenstar layouts.
export async function readAlternateLayout(worker,canvas,bitmap,words,scale,pair,type){
 const split=Math.round(((pair[0].bbox.x0+pair[0].bbox.x1)+(pair[1].bbox.x0+pair[1].bbox.x1))/4),columns=[];
 for(const [index,eye]of ['OD','OS'].entries()){
  const left=pair[index].bbox.x0<split?0:split,width=left===0?split:canvas.width-split;
  const top=Math.max(0,pair[index].bbox.y1);
  const endWords=words.filter(w=>w.bbox.y0>top&&((type==='lenstar'&&/^Target/i.test(w.text))||(type==='compact'&&/^Alcon$/i.test(w.text))));
  const bottom=endWords.length?Math.min(...endWords.map(w=>w.bbox.y0))+(type==='lenstar'?22*scale:-2*scale):canvas.height;
  await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
  const {data}=await worker.recognize(canvas,{rectangle:{left,top,width,height:bottom-top}},{text:true,blocks:true});
  const rows=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
  const cells={};
  for(const [label,key]of [['AL','al'],['ACD','acd'],['LT','lt'],['WTW','wtw'],['K1','k1'],['K2','k2']]){
   const labelPattern=key==='wtw'?'(?:WTW|WIW|WW)':key==='k2'?'(?:K2|x2|2)':label;
   const pattern=new RegExp('^'+labelPattern+'(?=[.:\\[\\s\\d]|$)','i');
   const k1=rows.flatMap(l=>l.words).find(w=>/^K1[:\[]/i.test(w.text));
   const isLabel=w=>pattern.test(w.text)&&(key!=='k2'||/^K2/i.test(w.text)||k1&&Math.abs(w.bbox.x0-k1.bbox.x0)<6*scale&&w.bbox.y0>k1.bbox.y0&&w.bbox.y0-k1.bbox.y0<25*scale);
   const row=rows.find(l=>l.words.some(isLabel));if(!row)continue;
   const start=row.words.findIndex(isLabel);
   // Limit to the labeled cell, before the next unit/measurement or standard deviation.
   const joined=row.words.slice(start).map(w=>w.text).join(' ');
   const re=type==='lenstar'?new RegExp('^'+labelPattern+'\\s*\\[[^\\]]+\\]\\s*(\\d+(?:\\.\\d+)?)','i'):new RegExp('^'+labelPattern+'\\s*[.:]?\\s*(\\d+(?:\\.\\d+)?)','i');
   const match=joined.match(re);if(!match)continue;
   const begin=match[0].length-match[1].length,end=match[0].length;
   let offset=0,chosen=[];
   for(const word of row.words.slice(start)){
    const chars=word.symbols||[];let pos=offset;
    for(const symbol of chars){if(pos>=begin&&pos<end)chosen.push(symbol.bbox);pos+=symbol.text.length;}
    offset+=word.text.length+1;
   }
   let value=match[1],region=null;
   if(chosen.length){
    const x=Math.min(...chosen.map(b=>b.x0))/scale-1,y=Math.min(...chosen.map(b=>b.y0))/scale-2;
    const w=(Math.max(...chosen.map(b=>b.x1))/scale-x)+1,h=(Math.max(...chosen.map(b=>b.y1))/scale-y)+2;
    region={x,y,width:w,height:h};
    const crop=document.createElement('canvas');crop.width=Math.ceil(w*5)+40;crop.height=Math.ceil(h*5)+40;const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,x,y,w,h,20,20,w*5,h*5);
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.'});
    for(const threshold of [200,225]){
     ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(bitmap,x,y,w,h,20,20,w*5,h*5);const pixels=ctx.getImageData(0,0,crop.width,crop.height);for(let i=0;i<pixels.data.length;i+=4){const v=pixels.data[i]<threshold?0:255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;}ctx.putImageData(pixels,0,0);
     const candidate=(await worker.recognize(crop)).data.text.trim();if(/^\d+\.\d{1,2}$/.test(candidate)){value=candidate;break;}
    }
   }
   cells[key]={value,region,originalLine:joined};
  }
  columns.push({eye,text:data.text,cells,header:eye,layout:type});
 }
 return columns;
}
