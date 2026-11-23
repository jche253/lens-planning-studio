import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseReading,readNumberCrop} from '../app/ocr-number.js';
test('numeric OCR chooses agreement over the first plausible reading',()=>{
 assert.equal(chooseReading('al',['23.63','23.68','23.68','23.68']).value,'23.68');
 assert.equal(chooseReading('k2',['143.65','43.65','43.65','4365']).value,'43.65');
});
test('ties, single readings and lost decimals are withheld',()=>{
 for(const readings of [['43.65','43.66'],['43.65'],['4365','4365']])assert.equal(chooseReading('k2',readings).value,'');
});
test('numeric agreement retains precision without counting equivalent strings separately',()=>{
 assert.equal(chooseReading('k1',['43.4','43.40','43.40']).value,'43.40');
});

test('a contradictory second scale withholds a majority wrong digit',async()=>{
 const previous=globalThis.document;
 const context={fillRect(){},drawImage(){},getImageData(){return {data:new Uint8ClampedArray(4)};},putImageData(){}};
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const reads=['43.85','4385','43.85','43 8 .','43.65','4385'];
  const worker={setParameters:async()=>{},recognize:async()=>({data:{text:reads.shift()}})};
  const result=await readNumberCrop(worker,{}, {x:0,y:0,width:30,height:10},'k2','4365','lenstar');
  assert.equal(result.value,'');assert.equal(result.agreement,'uncertain');
  assert.deepEqual(result.candidates,['43.85','43.65']);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
