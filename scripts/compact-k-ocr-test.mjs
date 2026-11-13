import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
// Pass the local compact-report regression image; do not commit clinical images.
if(!process.argv[2])throw Error('Usage: node scripts/compact-k-ocr-test.mjs <image-path>');
const b=await chromium.launch({channel:'msedge'});
try{
 const p=await b.newPage();await p.goto(process.env.TEST_URL||'http://127.0.0.1:5180/');
 const result=await p.evaluate(async base64=>{
  const {readImage}=await import('/app/source-reader.js');const {extractBiometricLayout}=await import('/app/biometric-layout.js');
  const read=await readImage(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:'image/png'}));
  return extractBiometricLayout(read.columns);
 },(await readFile(process.argv[2])).toString('base64'));
 for(const [eye,k1,k2,axis1,axis2] of [['OD','41.07','43.06','104','14'],['OS','39.40','43.81','78','168']]){
  for(const [key,value] of Object.entries({k1,k2,axis1,axis2}))assert.equal(result.items.find(i=>i.eye===eye&&i.key===key)?.value,value,eye+' '+key);
 }
 assert.ok(result.observations.some(o=>o.eye==='OS'&&o.value==='Aphakic'));
 console.log('PASS actual-image OCR: standard OD/OS K values and axes; source lens status retained');
}finally{await b.close();}
