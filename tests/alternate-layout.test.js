import test from 'node:test';
import assert from 'node:assert/strict';
import {readAlternateLayout} from '../app/alternate-layout.js';

test('Lenstar R2 tolerates leading label whitespace and a radius decimal read as a space',async()=>{
 const texts=[' R2[mm/D~]7.73/43.65','R2[mm/D~]7 7343.66'];
 let call=0;
 const worker={setParameters:async()=>{},recognize:async()=>{
  const words=[{text:'AL',bbox:{x0:0,y0:15}},{text:'24.50',bbox:{x0:20,y0:15}},{text:'R1[mm/D]',bbox:{x0:10,y0:20}},{text:'7.89/42.77',bbox:{x0:30,y0:20}}];
  return {data:{text:'',blocks:[{paragraphs:[{lines:[{words},{words:texts[call++].split(/(?<=7) /).map(text=>({text,bbox:{x0:10,y0:30}}))}]}]}]}};
 }};
 const result=await readAlternateLayout(worker,{width:200,height:100},null,[],1,[{bbox:{x0:0,x1:20,y1:10}},{bbox:{x0:150,x1:170,y1:10}}],'lenstar');
 assert.deepEqual(result[0].cells.k2.candidates,['43.65']);
 assert.equal(result[0].cells.k2.value,'');
 assert.deepEqual(result[1].cells.k2.candidates,['43.66']);
});

test('a missing Lenstar R1 gets a labeled retry without substituting TK1',async()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(4)}),putImageData(){}})})};
 try{
  const row=(label,value)=>({words:[{text:label,bbox:{x0:10,y0:20}},{text:value,bbox:{x0:30,y0:20}}]});
  let calls=0;
  const worker={setParameters:async()=>{},recognize:async()=>({data:{text:'',blocks:[{paragraphs:[{lines:++calls%2?[row('AL[mm]','24.50'),row('R2[mm/D]','7.73/43.65')]:[row('TK1','44.00'),row('R1[mm/D]','7.89/42.77')]}]}]}})};
  const result=await readAlternateLayout(worker,{width:200,height:100},null,[],1,[{bbox:{x0:0,x1:20,y1:10}},{bbox:{x0:150,x1:170,y1:10}}],'lenstar');
  assert.equal(calls,4);
  for(const column of result){assert.deepEqual(column.cells.k1.candidates,['42.77']);assert.deepEqual(column.cells.k2.candidates,['43.65']);}
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
