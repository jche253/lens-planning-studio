import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'msedge'});
try {
 const p=await b.newPage(); await p.goto('http://127.0.0.1:5180');
 const requests=[];p.context().on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5180'))requests.push(r.url());});
 const openHelper=async()=>{const options=p.locator('details.transfer-options');if(!await options.evaluate(el=>el.open))await options.locator('summary').first().click();await p.locator('[data-action="barrett-helper"]').click();};const popup=p.waitForEvent('popup');await openHelper();const h=await popup;
 await h.waitForSelector('table');assert.equal(await h.locator('article').count(),2);
 assert.match(await h.locator('body').textContent(),/al: enter a value from 12 to 38/);
 assert.equal(await h.getByRole('button',{name:'Go to autofill in Lens planning'}).count(),1);
 assert.equal(await h.getByRole('button',{name:'Copy OD Axial length',exact:true}).isDisabled(),true);
 await p.locator('[data-eye="OD"][data-field="al"]').fill('24.5');await p.locator('[data-eye="OD"][data-field="al"]').dispatchEvent('change');
 await h.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('STALE'));
 assert.equal(await h.locator('button:enabled').count(),0);
 const next=p.waitForEvent('popup');await openHelper();const fresh=await next;
 await fresh.waitForSelector('table');assert.equal(h.isClosed(),true);assert.match(await fresh.locator('article').first().textContent(),/24.5 mm/);
 const closed=fresh.waitForEvent('close',{timeout:5000});p.once('dialog',d=>d.accept());await p.locator('[data-action="new"]').click();await closed;
 const navigationPopup=p.waitForEvent('popup');await openHelper();const navigationHelper=await navigationPopup;
 await navigationHelper.getByRole('button',{name:'Go to autofill in Lens planning'}).click();
 await p.locator('[data-action^="autofill:"]').first().waitFor();
 assert.equal(await p.getByRole('button',{name:'Manual copy helper',exact:true}).count(),1);
 assert.deepEqual(requests,[]);console.log('PASS popup, missing fields, stale protection, refresh, case clearing and no outbound requests');
}finally{await b.close();}
