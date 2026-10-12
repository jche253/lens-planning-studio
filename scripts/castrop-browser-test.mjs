import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('tmp/castrop-checks',{recursive:true});
const b=await chromium.launch({channel:'msedge'}),errors=[];
try{
 for(const mobile of [false,true]){
  const p=await b.newPage(mobile?{...devices['iPhone 13']}:{viewport:{width:1440,height:1100}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173');
  assert.equal(await p.locator('[data-formula]').inputValue(),'Barrett Universal II');
  await p.locator('[data-action="sample"]').click();
  await p.locator('[data-formula]').selectOption('Castrop');
  for(const [eye,lens]of [['OD','LI61AO'],['OS','Akreos AO60']]){
   await p.locator(`[data-review-lens="${eye}"]`).selectOption(lens);
   if(mobile)await p.locator(`[data-action="eye:${eye}"]`).click();
   await p.locator(`[data-setting="acdDefinition"][data-eye="${eye}"]`).selectOption('Epithelium to anterior lens');
   await p.locator(`[data-setting="castropAlType"][data-eye="${eye}"]`).selectOption('Traditional optical AL');
   await p.locator(`[data-setting="castropElpAlBasis"][data-eye="${eye}"]`).selectOption('Measured AL');
  }
  for(let i=0;i<2;i++){
   await p.locator('[data-key="castropProfile"]').nth(i).selectOption('2024 chapter regression');
   // Synthetic constants are UI fixtures, not lens-specific clinical profiles.
   for(const [key,value]of [['castropC','.36'],['castropH','0'],['castropR','0']]){
    await p.locator(`[data-key="${key}"]`).nth(i).fill(value);await p.locator(`[data-key="${key}"]`).nth(i).blur();
   }
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('[data-key="castropC"]').first().scrollIntoViewIfNeeded();
  await p.screenshot({path:`tmp/castrop-checks/${mobile?'mobile':'desktop'}-inputs.png`});
  await p.locator('.panel-bottom [data-action="Plan"]').click();
  assert.equal(await p.locator('[data-key="castropH"]').first().inputValue(),'0');
  await p.locator('[data-action="calculate"]').click();
  assert.equal(await p.locator('.formula-result').count(),2);
  assert.match(await p.locator('#report-paper').textContent(),/Castrop C \/ H/);
  const download=p.waitForEvent('download');await p.locator('[data-action="pdf"]').click();await(await download).saveAs(`tmp/castrop-checks/${mobile?'mobile':'desktop'}.pdf`);
  if(!mobile){
   await p.locator('nav [data-action="Review"]').click();
   await p.locator('[data-review-lens="OD"]').selectOption('enVista MX60E');
   assert.equal(await p.locator('[data-key="castropC"]').first().inputValue(),'');
   assert.equal(await p.locator('[data-key="castropProfile"]').first().inputValue(),'Choose a matching profile');
   assert.match(await p.locator('.lens-constant-panel').first().textContent(),/0.2744/);
   await p.locator('.panel-bottom [data-action="Plan"]').click();await p.locator('[data-action="calculate"]').click();
   assert.equal(await p.locator('.formula-result').count(),1);
   assert.match(await p.locator('#report-paper').textContent(),/Select a matching 2024/);
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS: desktop/mobile Castrop bilateral results, new lenses, explicit zero constants, PDF, reset on lens change, no automatic registry use.');
}finally{await b.close();}
