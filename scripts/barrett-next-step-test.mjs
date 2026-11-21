import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'msedge'});try{const p=await b.newPage();await p.goto('http://127.0.0.1:5180');await p.locator('[data-action="sample"]').click();await p.locator('[data-action^="use-optical:"]').first().click();assert.equal(await p.locator('[data-key="constant"]').first().inputValue(),'119.3');assert.equal(await p.locator('.barrett-next [data-action^="autofill:"]').count(),3);assert.match(await p.locator('.barrett-next').textContent(),/Inputs ready/);await p.locator('[data-review-lens="OU"]').selectOption('CC60WF');assert.equal(await p.locator('[data-key="constant"]').first().inputValue(),'');assert.match(await p.locator('.barrett-next').textContent(),/Select Use stored optical constant/);await p.locator('[data-review-lens="OU"]').selectOption('Alcon ACIOL (size by WTW)');
assert.match(await p.locator('.barrett-constant-card').textContent(),/115\.3/);
for(const side of ['OD','OS']){const wtw=p.locator('[data-eye="'+side+'"][data-field="wtw"]');await wtw.fill('12.0');await wtw.blur();}
assert.match(await p.locator('.review-lenses:has([data-review-lens])').textContent(),/MTA4U0/);
assert.equal(await p.locator('[data-review-lens="OU"]').inputValue(),'Alcon ACIOL (size by WTW)');
await p.locator('.lens-constant-panel summary').click();
await p.locator('[data-key="constant"]').fill('115.4');
await p.locator('[data-key="constant"]').blur();
assert.match(await p.locator('.barrett-next').textContent(),/Inputs ready/);
await p.locator('[data-review-lens="OU"]').selectOption('TECNIS DIB00');await p.locator('[data-action^="use-optical:"]').first().click();await p.locator('.barrett-next').screenshot({path:'tmp/barrett-next-step.png'});console.log('PASS direct review CTAs, stored constants without typing, ACD guidance, changed lens clears constant');}finally{await b.close();}
