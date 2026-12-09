import test from 'node:test';
import assert from 'node:assert/strict';
import {readScreenshot} from '../app/ocr-retry.js';

const sample=(text)=>({text,redactionRows:[]});
const oneEye='OD\nAL 23.50 mm\nK1 41.00 D\n';

test('complete single-eye report stops after the first scan',async()=>{
 let scans=0;
 await readScreenshot(null,assert.fail,async()=>{
  scans++;
  return sample(oneEye+'K2 42.00 D');
 });
 assert.equal(scans,1);
});

test('two matching rescans fill only the missing field and preserve first-pass values',async()=>{
 const progress=[];
 const reports=[sample(oneEye),sample('OD\nAL 22.50 mm\nK2 42.10 D'),sample('OD\nK2 42.1 D')];
 const result=await readScreenshot(null,(...args)=>progress.push(args),async(file,options)=>{
  if(options)assert.deepEqual([...options.targets.get('OD')],['k2']);
  return reports.shift();
 });
 assert.deepEqual(progress,[[1,3,['OD K2']],[2,3,['OD K2']]]);
 assert.deepEqual(result.recovered,['OD K2']);
 assert.deepEqual(result.parsed.items.map(i=>Number(i.value)),[23.5,41,42.1]);
});

test('stops at three retries and never borrows the other eye or TK',async()=>{
 let scans=0;
 const result=await readScreenshot(null,()=>{},async()=>{
  scans++;
  return sample(scans===1?oneEye:'OD\nTK2 41.90 D\nOS\nK2 42.00 D');
 });
 assert.equal(scans,4);
 assert.deepEqual(result.recovered,[]);
});

test('contradictory readings and a failed retry preserve the initial report',async()=>{
 for(const additional of [['42.1','42.2','42.2'],['42.1',null]]){
  const reports=[oneEye,...additional.map(v=>v&&'OD\nK2 '+v+' D')];
  const result=await readScreenshot(null,()=>{},async()=>{
   const text=reports.shift();
   if(!text)throw Error('scan failed');
   return sample(text);
  });
  assert.deepEqual(result.parsed.items.map(i=>i.key),['al','k1']);
 }
});

test('an explicit dash and conflicting crop candidates stay blank',async()=>{
 const read={
  text:'OD',redactionRows:[],
  columns:[{eye:'OD',text:'AL \u2014',cells:{
   k1:{value:'',candidates:['43.65','43.85']},k2:{value:'44.10'}
  }}]
 };
 const result=await readScreenshot(null,assert.fail,async()=>read);
 assert.deepEqual(result.parsed.items.map(item=>item.key),['k2']);
 assert.equal(result.parsed.unresolved[0].key,'k1');
});
