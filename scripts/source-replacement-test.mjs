import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {jsPDF} from 'jspdf';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173');
await p.locator('[data-patient="name"]').fill('Previous');await p.locator('[data-patient="name"]').blur();await p.locator('[data-eye="OD"][data-field="al"]').fill('30');await p.locator('[data-eye="OD"][data-field="al"]').blur();
const pdf=new jsPDF();pdf.text(['Patient Last Name: Replacement','Patient ID: 0002','OD','Axial length 24.12 mm','K1 43.25 D','K2 44.10 D','OS','Axial length 24.08 mm','K1 43.25 D','K2 44.10 D'],20,20);await fs.writeFile('tmp/replacement.pdf',new Uint8Array(pdf.output('arraybuffer')));
await p.locator('#upload').setInputFiles('tmp/replacement.pdf');await p.getByText(/measurements processed/).waitFor();assert.equal(await p.locator('[data-patient="name"]').inputValue(),'Replacement');assert.equal(await p.locator('[data-eye="OD"][data-field="al"]').inputValue(),'24.12');assert.equal(await p.locator('dialog[open]').count(),0);
if(process.env.BIOMETRY_IMAGE){
 await p.locator('#upload').setInputFiles(process.env.BIOMETRY_IMAGE);await p.getByText(/16 measurements processed/).waitFor({timeout:90000});
 const expected={OD:{al:'24.56',k1:'41.80',k2:'42.23',axis1:'80',axis2:'170',acd:'3.38',lt:'4.60',wtw:'12.3'},OS:{al:'24.83',k1:'41.42',k2:'42.11',axis1:'133',axis2:'43',acd:'4.00',lt:'3.79',wtw:'12.4'}};
 for(const [eye,fields]of Object.entries(expected))for(const [key,value]of Object.entries(fields))assert.equal(await p.locator(`[data-eye="${eye}"][data-field="${key}"]`).inputValue(),value);
 assert.equal(await p.locator('[data-patient="id"]').inputValue(),'');assert.equal(await p.locator('.source-tabs button').count(),1);
 // A new upload during OCR wins even when the earlier worker completes afterward.
 await p.locator('#upload').setInputFiles(process.env.BIOMETRY_IMAGE);await p.locator('#upload').setInputFiles('tmp/replacement.pdf');await p.getByText(/measurements processed/).waitFor();await p.waitForTimeout(8000);assert.equal(await p.locator('[data-eye="OD"][data-field="al"]').inputValue(),'24.12');assert.equal(await p.locator('[data-eye="OD"][data-field="lt"]').inputValue(),'');assert.equal(await p.locator('.source-tabs button').count(),1);
 const scanned=new jsPDF();scanned.addImage(new Uint8Array(await fs.readFile(process.env.BIOMETRY_IMAGE)),'PNG',10,20,190,75.4);await fs.writeFile('tmp/scanned-biometry.pdf',new Uint8Array(scanned.output('arraybuffer')));
 await p.locator('#upload').setInputFiles('tmp/scanned-biometry.pdf');await p.getByText(/measurements processed/).waitFor({timeout:90000});assert.equal(await p.locator('[data-eye="OD"][data-field="k1"]').inputValue(),'41.80');assert.equal(await p.locator('[data-eye="OS"][data-field="k2"]').inputValue(),'42.11');
}
assert.deepEqual(errors,[]);await browser.close();console.log('PASS: automatic source replacement, previous identity/measurements cleared, single source; supplied-image/PDF and late OCR checks when configured');
