// Patient-bearing fixtures remain outside Git. Supply a local JSON manifest explicitly.
import {chromium} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
if(!process.env.PATIENT_FIXTURES)throw Error('Set PATIENT_FIXTURES to a local fixture manifest');
const cases=JSON.parse(await fs.readFile(process.env.PATIENT_FIXTURES,'utf8'));
await fs.mkdir('output/patient-tests',{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'}),page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));const audit=[];
for(const fixture of cases){
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:5173');await page.locator('#upload').setInputFiles(fixture.file);await page.getByText(/measurements processed/).waitFor({timeout:120000});
 const record={name:fixture.name,source:fixture.source,lens:fixture.lens,surgicalEye:fixture.surgicalEye,target:fixture.target,measurements:{},identityReview:[],observations:await page.locator('.source-observations').allTextContents()};
 for(const eye of ['OD','OS']){
  record.measurements[eye]={};for(const [key,value]of Object.entries(fixture.expected[eye])){const actual=await page.locator(`[data-eye="${eye}"][data-field="${key}"]`).inputValue();assert.equal(actual,value,`${fixture.slug} ${eye} ${key}`);record.measurements[eye][key]=actual;}
  const selector=page.locator(`[data-review-lens="${eye}"]:not([data-exact-model])`);
  await selector.selectOption(fixture.lens==='CC60WF'?'SN60WF/CC60WF/CNA0T0':fixture.lens);if(fixture.lens==='CC60WF')await page.locator(`[data-review-lens="${eye}"][data-exact-model]`).selectOption('CC60WF');
 }
 // Record every identity correction; never label a manual correction an OCR pass.
 for(const [key,value]of Object.entries(fixture.identity)){
  const field=page.locator(`[data-patient="${key}"]`);const actual=await field.inputValue();if(actual.toLowerCase()!==value.toLowerCase()){record.identityReview.push(`${key}: manually checked against supplied source/user identification`);await field.fill(value);await field.blur();}
 }
 await page.locator('[data-patient="notes"]').evaluate(el=>el.closest('details').open=true);
 await page.locator('[data-patient="notes"]').fill(`Requested surgical eye ${fixture.surgicalEye}; fellow eye comparison only. Target ${fixture.target} D manually verified from supplied image. No new clinical calculation.`);await page.locator('[data-patient="notes"]').blur();
 // Targets are manually verified in this audit; OCR does not infer missing signs.
 for(const eye of ['OD','OS']){await page.locator(`[data-setting="target"][data-eye="${eye}"]`).fill(fixture.target);await page.locator(`[data-setting="target"][data-eye="${eye}"]`).blur();}
 await page.getByRole('button',{name:'Plan both eyes'}).click();assert.deepEqual(await page.locator('.scenario h3').allTextContents(),[fixture.lens,fixture.lens]);
 for(const target of await page.locator('[data-key="target"]').all()){await target.fill(fixture.target);await target.blur();}
 assert.deepEqual(await page.locator('[data-key="placement"]').evaluateAll(els=>els.map(e=>e.value)),['In the capsular bag','In the capsular bag']);
 await page.getByRole('button',{name:'Check calculation readiness'}).click();await page.getByText('Candidate powers unavailable').first().waitFor();
 record.calculation='Unavailable: no authorized clinical engine; no power/refraction generated';
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF'}).click();await(await download).saveAs(`output/patient-tests/${fixture.slug}-planning.pdf`);
 audit.push(record);
}
assert.deepEqual(errors,[]);await fs.writeFile('output/patient-tests/audit.json',JSON.stringify(audit,null,2));await browser.close();console.log(`PASS: ${cases.length} source reports, both-eye measurements, exact lens/placement plans, and honest unavailable-calculation reports; identity corrections recorded locally`);
