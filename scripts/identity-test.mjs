import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {jsPDF} from 'jspdf';
import fs from 'node:fs/promises';
await fs.mkdir('tmp',{recursive:true});
const source='Patient Last Name: Example\nPatient ID: 000123\nSurgeon: Dr. Demo\nOD\nAxial length 24.12 mm\nK1 43.25 D\nK2 44.10 D\nOS\nAxial length 24.08 mm\nK1 43.25 D\nK2 44.10 D';
const pdf=new jsPDF();pdf.setFontSize(14);pdf.text(source.split('\n'),20,20);await fs.writeFile('tmp/synthetic-identity.pdf',new Uint8Array(pdf.output('arraybuffer')));
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined});const page=await browser.newPage({viewport:{width:1440,height:1100}});const dialogs=[];page.on('dialog',d=>{dialogs.push(d.message());d.accept();});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.setContent('<pre style="font:34px Arial;line-height:1.7;margin:40px"></pre>');await page.locator('pre').evaluate((el,text)=>el.textContent=text,source);await page.screenshot({path:'tmp/synthetic-identity.png'});
await page.goto(process.env.TEST_URL||'http://127.0.0.1:5173');
for(const file of ['tmp/synthetic-identity.pdf','tmp/synthetic-identity.png']){
 if(file.endsWith('png'))await page.locator('[data-action="new"]').click();
 await page.locator('#upload').setInputFiles(file);await page.waitForFunction(()=>!document.querySelector('#upload')?.disabled,{},{timeout:60000});
 for(const [key,value]of Object.entries({name:'Example',id:'000123',surgeon:'Dr. Demo'}))assert.equal(await page.locator(`[data-patient="${key}"]`).inputValue(),value);
 assert.equal(await page.locator('[data-action^="confirm:"]').count(),0);
 const n=dialogs.length;await page.getByRole('button',{name:'Plan both eyes'}).click();assert.equal(dialogs.length,n);assert.equal(await page.locator('.scenario').count(),2);
 await page.getByRole('button',{name:'Check calculation readiness'}).click();await page.locator('[data-action="pdf"]').waitFor({timeout:5000}).catch(async e=>{console.log(file,await page.locator('body').innerText());throw e;});assert.equal(dialogs.length,n);
 await page.locator('[data-action="Review"]:visible').first().click();
}
await page.locator('[data-patient="surgeon"]').fill('Manual surgeon');await page.locator('[data-patient="surgeon"]').blur();await page.locator('#upload').setInputFiles('tmp/synthetic-identity.pdf');await page.getByText('Different case details found').waitFor();assert.equal(await page.locator('[data-patient="surgeon"]').inputValue(),'Manual surgeon');await page.getByRole('button',{name:'Use extracted',exact:true}).click();assert.equal(await page.locator('[data-patient="surgeon"]').inputValue(),'Dr. Demo');await page.screenshot({path:'tmp/identity-desktop.png',fullPage:true});await page.setViewportSize({width:360,height:800});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);console.log('PASS: PDF + image identity autofill; ID zeros; two-eye planning without confirmations; snapshot; surgeon conflict; mobile width');await browser.close();
