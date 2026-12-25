import assert from 'node:assert/strict';
import {resolve} from 'node:path';

// Uses only the existing synthetic report and a fake token. No live Google calls.
export async function testContributions(page,ctx,extensionURL,png){
 await page.getByText('Contribute measurement crops',{exact:true}).click();
 assert.ok(await page.locator('#contribution-enabled').isChecked());
 assert.equal(await page.locator('#contribution-auto').isChecked(),false);
 assert.ok(await page.locator('#contribute').isVisible());
 await page.evaluate(()=>{
  window.registrations=0;window.contributionRequests=[];window.allowContribution=false;window.failContribution=true;
  chrome.permissions.request=async()=>window.allowContribution;
  chrome.permissions.contains=async()=>true;
  chrome.permissions.remove=async()=>true;
  const assertRegistration=options=>{if(options.body!==JSON.stringify({action:'register',optIn:true}))throw Error('Unexpected registration data');};
  const realFetch=window.fetch;
  window.fetch=async(url,options)=>{
   if(!String(url).startsWith('https://script.google.com/'))return realFetch(url,options);
   if(JSON.parse(options.body).action==='register'){
    assertRegistration(options);window.registrations++;
    return new Response(JSON.stringify({ok:true,label:'contributor-test',token:'a'.repeat(64)}));
   }
   window.contributionRequests.push({url,options,body:JSON.parse(options.body)});
   if(window.failContribution)throw new TypeError('Synthetic network failure');
   return new Response(JSON.stringify({ok:true,receipt:'1'.repeat(32)}),{status:200,headers:{'Content-Type':'application/json'}});
  };
 });

 await page.locator('#contribution-auto').click();
 await page.locator('#automatic-confirm').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-status').textContent.includes('declined'));
 assert.equal(await page.locator('#contribution-auto').isChecked(),false);
 await page.locator('#contribute').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-status').textContent.includes('declined'));
 assert.ok(await page.locator('#contribution-enabled').isChecked());
 assert.equal(await page.evaluate(()=>window.registrations),0);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('barrett-contribution-v1'))),{enabled:true,automatic:false,autoVerified:false});
 await page.evaluate(()=>{window.allowContribution=true;});
 await page.locator('#contribute').click();
 await page.locator('#contribution-close').waitFor();
 assert.equal(await page.evaluate(()=>window.registrations),1);
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),0);
 const another=await ctx.newPage();await another.goto(extensionURL);
 await another.getByText('Recognition improvements',{exact:true}).click();
 await another.getByText('Contribute measurement crops',{exact:true}).click();
 assert.equal(await another.locator('#contribution-enabled').isChecked(),true);
 assert.equal(await another.locator('#contribution-auto').isChecked(),false);
 assert.equal(await another.locator('#contribution-token').inputValue(),'a'.repeat(64));
 await another.evaluate(()=>{chrome.permissions.remove=async()=>true;});
 await another.locator('#contribution-enabled').uncheck();
 await page.waitForFunction(()=>!document.querySelector('#contribution-enabled').checked);
 assert.equal(await page.locator('#contribute').isVisible(),false);
 assert.equal(await page.locator('#contribution-dialog').isVisible(),false);
 await another.reload();
 assert.equal(await another.locator('#contribution-enabled').isChecked(),false);
 await another.close();
 await page.locator('#contribution-enabled').check();
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),0);
 await page.locator('#contribute').click();await page.waitForFunction(()=>document.querySelector('#contribution-source').width>1);
 assert.equal(await page.locator('#contribution-send').isDisabled(),true);
 await page.getByText('Enter crop coordinates instead',{exact:true}).click();
 for(const [key,value]of Object.entries({x:30,y:30,width:250,height:200}))await page.locator('#contribution-'+key).fill(String(value));
 await page.locator('#contribution-apply-crop').click();
 assert.equal(await page.locator('#contribution-preview').isVisible(),true);
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),0);
 // The synthetic source has three identifier rows followed by biometry.
 const previewData=await page.locator('#contribution-preview').getAttribute('src');
 const pixels=await page.evaluate(async()=>{
  const crop=document.querySelector('#contribution-preview');
  await crop.decode();
  const reference=document.createElement('canvas'),rendered=document.createElement('canvas');
  for(const canvas of [reference,rendered]){canvas.width=250;canvas.height=200;}
  const original=reference.getContext('2d'),masked=rendered.getContext('2d');
  original.drawImage(document.querySelector('#preview'),30,30,250,200,0,0,250,200);
  masked.drawImage(crop,0,0);
  const covered=[22,50,78].every(y=>masked.getImageData(0,y,250,1).data.every((value,i)=>value===(i%4===3?255:0)));
  const measurements=original.getImageData(0,130,250,70).data;
  const maskedMeasurements=masked.getImageData(0,130,250,70).data;
  return {covered,originalIntact:original.getImageData(0,22,1,1).data[0]===255,
   readingsPreserved:measurements.some((value,i)=>i%4!==3&&value===0)&&measurements.every((value,i)=>value===maskedMeasurements[i])};
 });
 assert.deepEqual(pixels,{covered:true,originalIntact:true,readingsPreserved:true});
 await page.screenshot({path:'tmp/direct-contribution-preview.png'});
 // Do not allow pasting a second report to replace the source while reviewing.
 await page.locator('#contribution-send').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-result').textContent==='Synthetic network failure');
 assert.equal(await page.locator('#contribution-preview').isVisible(),true);
 await page.evaluate(()=>{window.failContribution=false;});await page.locator('#contribution-send').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-result').textContent.startsWith('Saved.'));
 const sent=await page.evaluate(()=>window.contributionRequests);
 assert.equal(sent[1].body.image.base64,previewData.split(',')[1]);
 assert.equal(sent.length,2);assert.equal(sent[0].body.requestId,sent[1].body.requestId);
 assert.equal(sent[1].options.credentials,'omit');assert.equal(sent[1].body.attested,true);
 assert.deepEqual(Object.keys(sent[1].body).sort(),['attested','image','layout','requestId','token','values']);
 assert.doesNotMatch(JSON.stringify(sent[1].body.values),/Sample|Manual Physician|001234|sourceId|originalText/);
 const dimensions=await page.evaluate(async base64=>{const image=await createImageBitmap(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:'image/png'}));return [image.width,image.height];},sent[1].body.image.base64);
 assert.deepEqual(dimensions,[250,200]);assert.equal(await page.locator('#contribution-send').isDisabled(),true);
 await page.locator('#contribution-close').click();
 // A manual token alone must never enroll an existing user in automatic sharing.
 assert.equal(await page.locator('#contribution-auto').isChecked(),false);
 const registrationCount=await page.evaluate(()=>window.registrations);
 await page.locator('#contribution-auto').check();
 await page.locator('#automatic-confirm').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-status').textContent.includes('future imports'));
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),2);
 assert.equal(await page.evaluate(()=>window.registrations),registrationCount);
 const secondTab=await ctx.newPage();
 await secondTab.goto(extensionURL);
 assert.equal(await secondTab.locator('#contribution-auto').isChecked(),true);
 // Simulate an upgrade from 0.14.0 with an explicit opt-out, then a fresh profile.
 await secondTab.evaluate(()=>localStorage.setItem('barrett-contribution-v1',JSON.stringify({enabled:true,autoVerified:false,token:'a'.repeat(64)})));
 await page.waitForFunction(()=>!document.querySelector('#contribution-auto').checked);
 await secondTab.evaluate(()=>localStorage.removeItem('barrett-contribution-v1'));
 await page.waitForFunction(()=>document.querySelector('#contribution-auto').checked);
 // A second image can conflict with the existing case. Only the incoming
 // test image's isolated digits and OCR readings may leave the helper.
 const sample=resolve('tests/fixtures/screenshot-styles/barrett-large.png');
 await page.locator('#file').setInputFiles(sample);
 await page.locator('#automatic-setup').waitFor();
 assert.equal(await page.evaluate(()=>window.registrations),registrationCount);
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),2);
 await page.locator('#automatic-confirm').click();
 await page.waitForFunction(()=>document.querySelector('#contribution-status').textContent.startsWith('Automatic contribution saved.'),null,{timeout:60000});
 const auto=await page.evaluate(()=>window.contributionRequests.map(r=>r.body));
 assert.equal(await page.evaluate(()=>window.registrations),registrationCount+1);
 assert.equal(auto.length,3);
 assert.deepEqual(Object.keys(auto[2]).sort(),Object.keys(sent[1].body).sort());
 assert.equal(auto[2].layout,'Barrett form');
 assert.equal(auto[2].attested,true);
 const expected={OD:{al:'25.71',k1:'40.31',k2:'42.06'},OS:{al:'25.78',k1:'40.16',k2:'42.03'}};
 assert.ok(Object.values(auto[2].values).some(eye=>Object.keys(eye).length));
 for(const [eye,fields] of Object.entries(auto[2].values)){
  for(const [key,value] of Object.entries(fields))assert.equal(value,expected[eye][key]);
 }
 const size=await page.evaluate(async base64=>{
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:'image/png'}));
  return [bitmap.width,bitmap.height];
 },auto[2].image.base64);
 assert.deepEqual(size,[480,256]);
 // The free-text synthetic screenshot has no verified spatial measurement grid.
 await page.locator('#clear').click();
 await page.locator('#file').setInputFiles({name:'example.png',mimeType:'image/png',buffer:png});
 await page.waitForFunction(()=>document.querySelector('#contribution-status').textContent.includes('stayed local'),null,{timeout:60000});
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),3);
 await secondTab.locator('#contribution-auto').uncheck();
 await page.waitForFunction(()=>!document.querySelector('#contribution-auto').checked);
 await secondTab.close();
 await page.locator('#file').setInputFiles(sample);
 await page.waitForFunction(()=>!document.querySelector('#file').disabled,null,{timeout:60000});
 assert.equal(await page.evaluate(()=>window.contributionRequests.length),3);
 assert.equal(await page.locator('#contribution-status').textContent(),'');
 await page.locator('#contribution-enabled').uncheck();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('barrett-contribution-v1'))),{enabled:false});
 assert.equal(await page.locator('#contribution-token').inputValue(),'');assert.equal(await page.locator('#contribute').isVisible(),false);
 console.log('PASS contributions: manual retries, one-time permission, automatic digit crops, unsupported source, cross-tab opt-out');
}
