import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
try{
 const page=await browser.newPage();
 await page.addInitScript(()=>{
  window.sent=[];
  const run={withSuccessHandler(fn){this.success=fn;return this;},withFailureHandler(fn){this.failure=fn;return this;},uploadContribution(request){window.sent.push(request);setTimeout(()=>this.success({ok:true,receipt:'synthetic-receipt'}),50);}};
  window.google={script:{run}};
 });
 await page.goto(pathToFileURL(resolve('backend/google-drive/Index.html')).href);
 assert.equal(await page.locator('#upload').isDisabled(),true);
 const base64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=200;c.height=100;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,200,100);x.fillStyle='black';x.fillText('SYNTHETIC AL 24.12',10,50);return c.toDataURL().split(',')[1];});
 const file={name:'not-to-be-saved.png',mimeType:'image/png',buffer:Buffer.from(base64,'base64')};
 await page.locator('#file').setInputFiles(file);await page.locator('#preview').waitFor({state:'visible'});
 await page.locator('#token').fill('a'.repeat(64));assert.equal(await page.locator('#upload').isDisabled(),true);
 await page.locator('summary').click();await page.locator('[data-eye=OD][data-key=al]').fill('24.12');
 await page.locator('#confirm').check();await page.locator('#upload').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Saved.'));
 const sent=await page.evaluate(()=>window.sent);assert.equal(sent.length,1);assert.equal(sent[0].values.OD.al,'24.12');assert.equal(sent[0].attested,true);assert.equal(sent[0].image.mime,'image/png');assert.doesNotMatch(JSON.stringify(sent),/not-to-be-saved|filename/);
 assert.equal(await page.locator('#confirm').isChecked(),false);assert.equal(await page.locator('#preview').isVisible(),false);
 await page.locator('#file').setInputFiles(file);await page.locator('#preview').waitFor({state:'visible'});assert.equal(await page.locator('#upload').isDisabled(),true);assert.equal(await page.locator('[data-eye=OD][data-key=al]').inputValue(),'');
 console.log('PASS Drive portal: preview, explicit consent, numeric references, image re-encoding and no automatic repeat upload');
}finally{await browser.close();}
