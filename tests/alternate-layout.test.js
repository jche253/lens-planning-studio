import test from 'node:test';
import assert from 'node:assert/strict';
import {readAlternateLayout} from '../app/alternate-layout.js';

test('Lenstar R2 tolerates leading label whitespace and a radius decimal read as a space',async()=>{
 const texts=[' R2[mm/D~]7.73/43.65','R2[mm/D~]7 7343.66'];
 let call=0;
 const worker={setParameters:async()=>{},recognize:async()=>{
  const words=[{text:'R1[mm/D]',bbox:{x0:10,y0:20}},{text:'7.89/42.77',bbox:{x0:30,y0:20}}];
  return {data:{text:'',blocks:[{paragraphs:[{lines:[{words},{words:texts[call++].split(/(?<=7) /).map(text=>({text,bbox:{x0:10,y0:30}}))}]}]}]}};
 }};
 const result=await readAlternateLayout(worker,{width:200,height:100},null,[],1,[{bbox:{x0:0,x1:20,y1:10}},{bbox:{x0:150,x1:170,y1:10}}],'lenstar');
 assert.equal(result[0].cells.k2.value,'43.65');
 assert.equal(result[1].cells.k2.value,'43.66');
});
