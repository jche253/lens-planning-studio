// Recognize the compact desktop Barrett input form by title and a complete grid
// of paired, outlined inputs. If its geometry differs, defer to the other readers.
export async function readBarrettScreenshot(worker,bitmap,pageText,threshold=200){
 if(!(/Barrett\s+Universal/i.test(pageText)||(/lens\s*factor/i.test(pageText)&&/personal\s*constant/i.test(pageText)))||!/Patient/i.test(pageText)||!/Measurements/i.test(pageText))return null;
 const base=document.createElement('canvas');base.width=bitmap.width;base.height=bitmap.height;const ctx=base.getContext('2d');ctx.drawImage(bitmap,0,0);
 const sx=base.width/773,sy=base.height/572;
 if(Math.abs(sx/sy-1)>.07)return null;
 const img=ctx.getImageData(0,0,base.width,base.height).data;
 // Use the approximate layout only to find each rectangle. Cropping margins,
 // zoom and the optional rows can shift the actual input borders independently.
 const gray=(x,y)=>{if(x<0||x>=base.width||y<0||y>=base.height)return false;const i=(y*base.width+x)*4;return img[i]>80&&img[i]<242&&Math.max(img[i],img[i+1],img[i+2])-Math.min(img[i],img[i+1],img[i+2])<14;};
 function edge(x,y,w){
  const mid=Math.round((x+w/2)*sx);const edges=[];
  for(let j=Math.round(y*sy-11*sy);j<=Math.round(y*sy+11*sy);j++){
   if(!gray(mid,j))continue;let l=mid,r=mid;while(gray(l-1,j))l--;while(gray(r+1,j))r++;
   if(Math.abs((r-l+1)/sx-w)>Math.max(8,w*.15)||Math.abs(l/sx-x)>18)continue;
   const score=Math.abs(j/sy-y)+Math.abs((r-l+1)/sx-w)*.2;edges.push({l,r,j,score});
  }return edges;
 }
 const located=new Map();
 const rows=[['Axial Length',248],['Measured K1',285],['Measured K2',322],['Optical ACD',359],['Refraction',396],['Lens Thickness',490],['WTW',527]];
 const ids=[['Doctor Name',107,104],['Patient Name',348,104],['Patient ID',561,52]];
 const boxes=[...ids.map(([,x,w])=>[x,136,w]),[348,170,76],...rows.flatMap(([,y])=>[140,516].map(x=>[x,y,51]))];
 for(const [x,y,w] of boxes){const tops=edge(x,y,w),bottoms=edge(x,y+25,w);
  const pairs=tops.flatMap(t=>bottoms.filter(b=>Math.abs(t.l-b.l)<=4*sx&&Math.abs((b.j-t.j)/sy-25)<=3).map(b=>({t,b,score:t.score+b.score}))).sort((a,b)=>a.score-b.score);
  if(!pairs.length)return null;const {t}=pairs[0];
  located.set(`${x}:${y}`,{left:(t.l-2*sx)/sx,top:t.j/sy});
 }
 async function cell(x,y,w,numeric,signed=false){
  const box=located.get(`${x}:${y}`);x=box.left;y=box.top;
  const crop=document.createElement('canvas');crop.width=(w-6)*5+32;crop.height=19*5+32;const c=crop.getContext('2d');c.fillStyle='white';c.fillRect(0,0,crop.width,crop.height);c.drawImage(bitmap,(x+3)*sx,(y+3)*sy,(w-6)*sx,19*sy,16,16,(w-6)*5,95);
  const pixels=c.getImageData(0,0,crop.width,crop.height).data;if(!pixels.some((v,i)=>i%4===0&&v<130))return '';
  await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:numeric?'0123456789.+-':''});
  if(numeric){const mask=c.getImageData(0,0,crop.width,crop.height);for(let i=0;i<mask.data.length;i+=4){const v=mask.data[i]<threshold?0:255;mask.data[i]=mask.data[i+1]=mask.data[i+2]=v;}c.putImageData(mask,0,0);}
  let value=(await worker.recognize(crop)).data.text.trim();
  if(signed&&value){
   // A short leading minus can disappear in numeric OCR. Check the first
   // isolated ink run against the digit height rather than assuming polarity.
   c.fillStyle='white';c.fillRect(0,0,crop.width,crop.height);c.imageSmoothingEnabled=false;c.drawImage(bitmap,(x+3)*sx,(y+3)*sy,(w-6)*sx,19*sy,16,16,(w-6)*5,95);
   const ink=c.getImageData(0,0,crop.width,crop.height).data,runs=[];let run;
   for(let i=0;i<crop.width;i++){let lo=crop.height,hi=-1;for(let j=0;j<crop.height;j++)if((ink[4*(j*crop.width+i)]+2*ink[4*(j*crop.width+i)+1]+ink[4*(j*crop.width+i)+2])/4<80){lo=Math.min(lo,j);hi=j;}
    if(hi<0){run=null;continue;}if(!run){run={left:i,right:i,lo,hi};runs.push(run);}run.right=i;run.lo=Math.min(run.lo,lo);run.hi=Math.max(run.hi,hi);
   }
   const [first,...rest]=runs;if(first&&rest.length){const top=Math.min(...rest.map(r=>r.lo)),bottom=Math.max(...rest.map(r=>r.hi)),mid=(first.lo+first.hi)/2;
    if(first.right-first.left+1>=first.hi-first.lo+1&&(first.hi-first.lo+1)<0.32*(bottom-top+1)&&mid>top+.30*(bottom-top)&&mid<top+.78*(bottom-top)&&/^\d/.test(value))value='-'+value;
   }
  }
  return value;
 }
 const identity=[];for(const [label,x,w] of ids){const v=await cell(x,136,w,false);if(v)identity.push(label+': '+v);}
 const text=['Barrett Universal II',...identity],targets={},measurementCells=[];
 for(const [side,x] of [['R',140],['L',516]])for(const [label,y] of rows){
  const v=await cell(x,y,51,true,label==='Refraction');if(!/^[-+]?\d+(?:\.\d+)?$/.test(v))continue;
  if(label==='Refraction'){if(Math.abs(Number(v))<=10)targets[side==='R'?'OD':'OS']=v;continue;}
  const range={'Axial Length':[12,38],'Measured K1':[30,60],'Measured K2':[30,60],'Optical ACD':[0,6],'Lens Thickness':[2,8],'WTW':[8,14]}[label];
  if(Number(v)<range[0]||Number(v)>range[1])continue;
  const key={'Axial Length':'al','Measured K1':'k1','Measured K2':'k2'}[label];
  if(key){
   const box=located.get(`${x}:${y}`);
   measurementCells.push({eye:side==='R'?'OD':'OS',key,value:v,
    region:{x:(box.left+3)*sx,y:(box.top+3)*sy,width:45*sx,height:19*sy}});
  }
  const unit=label.startsWith('Measured')?'D':'mm';text.push(`${label} (${side}) ${v} (${unit})`);
 }
 const a=await cell(348,170,76,true),constant=/^\d+(\.\d+)?$/.test(a)&&Number(a)>=112&&Number(a)<=125?a:'';
 // The validated form grid locates the identity fields even when their text is illegible.
 const identityTops=ids.map(([,x])=>located.get(`${x}:136`).top);
 const identityRow={top:Math.floor(Math.min(...identityTops)*sy),bottom:Math.ceil((Math.max(...identityTops)+26)*sy)};
 return {identityRow,text:text.join('\n'),identityText:identity.join('\n'),barrettInputs:{targets,constant},measurementCells};
}



