// Preserve the native pixels of a single-image scanned page for OCR.
export async function nativeScan(page,pdfjs,fallback){
 const ops=await page.getOperatorList();const images=[];
 for(let i=0;i<ops.fnArray.length;i++)if(ops.fnArray[i]===pdfjs.OPS.paintImageXObject)images.push(ops.argsArray[i][0]);
 if(images.length!==1)return fallback;
 const data=page.objs.get(images[0]);if(!data||data.width<200||data.height<100)return fallback;
 const canvas=document.createElement('canvas');canvas.width=data.width;canvas.height=data.height;const ctx=canvas.getContext('2d');
 if(data.bitmap)ctx.drawImage(data.bitmap,0,0);
 else if(data.data&&[2,3].includes(data.kind)){
  const pixels=ctx.createImageData(data.width,data.height),step=data.kind===2?3:4;
  for(let i=0,j=0;i<data.data.length;i+=step,j+=4){pixels.data[j]=data.data[i];pixels.data[j+1]=data.data[i+1];pixels.data[j+2]=data.data[i+2];pixels.data[j+3]=step===4?data.data[i+3]:255;}ctx.putImageData(pixels,0,0);
 }else return fallback;
 return new Promise(r=>canvas.toBlob(r));
}
