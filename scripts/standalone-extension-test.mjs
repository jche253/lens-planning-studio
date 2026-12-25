import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdtemp} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {testContributions} from './contribution-test-helpers.mjs';
import {readFile} from 'node:fs/promises';
const path=resolve(process.env.EXTENSION_DIR||'extension/barrett');
const ctx=await chromium.launchPersistentContext(await mkdtemp(join(tmpdir(),'standalone-barrett-')),{channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:[`--disable-extensions-except=${path}`,`--load-extension=${path}`]});
try{
 const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');const id=new URL(worker.url()).host;
 const page=await ctx.newPage();page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 await page.goto(`chrome-extension://${id}/import.html`);
 await page.locator('[data-focus-eye=OD][data-focus-key=al]').click();
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.field),'al');
 await page.getByRole('button',{name:'Prefill Barrett - OD',exact:true}).click();assert.match(await page.locator('#status').textContent(),/al: enter a value/i);
 // Make an image fixture without patient information. No local web server needed.
 const source=await ctx.newPage();await source.setContent('<body style="font:24px Arial;background:white;width:850px;padding:30px"><div style="display:block"><div>Physician: Avery Stone<br>Patient last name: Sample<br>Patient ID: 001234</div><div>OD<br>AL 24.12 mm<br>K1 43.25 D<br>K2 44.10 D<br>ACD 3.20 mm</div><div>OS<br>AL 24.08 mm<br>K1 43.00 D<br>K2 44.00 D<br>ACD 3.10 mm</div></div></body>');
 const png=await source.screenshot();await source.close();
 await page.locator('#surgeon').fill('Manual Physician');
 await page.locator('#include-identity').check();
 await ctx.setOffline(true);
 assert.equal(await page.locator('#contribution-auto').isChecked(),true);
 await page.locator('#file').setInputFiles({name:'synthetic-biometry.png',mimeType:'image/png',buffer:png});
 await page.locator('#automatic-off').click();
 await page.waitForFunction(()=>document.querySelector('#file').disabled);
 assert.equal(await page.locator('#contribution-auto').isChecked(),false);
 await page.waitForFunction(()=>!document.querySelector('#file').disabled,{timeout:60000});
 console.log('OCR status:',await page.locator('#status').textContent());assert.doesNotMatch(await page.locator('#status').textContent(),/Could not read/);assert.equal(await page.locator('[data-side=OD] [data-field=k1]').inputValue(),'43.25');assert.equal(await page.locator('[data-side=OS] [data-field=k2]').inputValue(),'44.00');
 assert.equal(await page.locator('#name').inputValue(),'Sample');assert.equal(await page.locator('#id').inputValue(),'001234');assert.equal(await page.locator('#surgeon').inputValue(),'Manual Physician');
 const manifest=JSON.parse(await readFile(resolve('extension/barrett/manifest.json'),'utf8'));
 const buildInfo=await page.locator('#build-info').textContent();
 assert.equal(buildInfo.split(' · ')[0],'Version '+manifest.version);
 assert.ok(await page.locator('#include-identity').isChecked());
 await page.locator('#include-identity').uncheck();
 await ctx.setOffline(false);
 // Explicitly review/fill fields for transport testing independently of layout recognition.
 for(const [eye,al]of [['OD','24.12'],['OS','24.08']])for(const [key,value]of Object.entries({al,k1:'43.25',k2:'44.10',acd:'3.20',lt:'',wtw:''}))await page.locator(`[data-side=${eye}] [data-field=${key}]`).fill(value);
 assert.equal(await page.locator('#reviewed').count(),0);
 await page.locator('[data-side=OD] [data-field=al]').fill('24.12');
 await page.locator('[data-scenario="lens"]').selectOption('Alcon ACIOL (size by WTW)');
 await page.locator('[data-side=OD] [data-field=wtw]').fill('12.1');
 await page.locator('[data-side=OS] [data-field=wtw]').fill('12.0');
 assert.match(await page.locator('#mta-sizing').textContent(),/MTA4U0/);
 await page.locator('[data-scenario="lens"]').selectOption('TECNIS DIB00');
 const fields=['Axlength','MeasuredK1','MeasuredK2','OpticalACD','Refraction','LensThickness','WTW'];
 const fixture='<html><body><form>'+fields.flatMap(n=>[n,n+'0']).concat(['DoctorName','PatientName','PatientNo','LensFactor','Aconstant']).map(n=>`<input id="MainContent_${n}" value="${n.startsWith('Refraction')?'0':''}">`).join('')+'<select id="MainContent_IOLModel"><option>Personal Constant</option></select><input type="radio" name="index" id="MainContent_RadioButtonList1_0" value="337.5" checked><input type="radio" name="index" id="MainContent_RadioButtonList1_1" value="332"><input type="submit" id="MainContent_Button1" value="Calculate"></form><script>window.submits=0;document.querySelector("form").onsubmit=e=>{e.preventDefault();window.submits++}</script></body></html>';
 await ctx.route('https://calc.apacrs.org/**',r=>r.fulfill({contentType:'text/html',body:fixture}));
 await worker.evaluate(()=>{const create=chrome.tabs.create.bind(chrome.tabs);chrome.tabs.create=o=>create({...o,url:'about:blank'});});
 const opened=ctx.waitForEvent('page');await page.locator('[data-eye=OU]').click();const official=await opened;await official.goto('https://calc.apacrs.org/barrett_universal2105/');
 await official.waitForFunction(()=>document.querySelector('#MainContent_Axlength0')?.value==='24.08');assert.equal(await official.locator('#MainContent_Axlength').inputValue(),'24.12');assert.equal(await official.locator('#MainContent_Axlength0').inputValue(),'24.08');assert.equal(await official.locator('#MainContent_PatientName').inputValue(),'');assert.equal(await official.locator('#MainContent_PatientNo').inputValue(),'');assert.equal(await official.evaluate(()=>window.submits),0);
 await page.waitForFunction(()=>!document.querySelector('#clear').disabled);await page.screenshot({path:'tmp/standalone-helper.png',fullPage:true});
 assert.ok(await page.locator('#surgeon').isVisible());await page.locator('#include-identity').check();await page.locator('#name').fill('Edited');
 await page.getByText('Compare additional lenses',{exact:true}).click();await page.locator('[data-alt="Alcon ACIOL (size by WTW)"]').check();await page.getByLabel('Alcon ACIOL (size by WTW) A-constant').fill('115.4');
 await page.getByText('Compare refractive targets',{exact:true}).click();await page.locator('#extra-targets').fill('-0.5, 0, 0.00');
 await worker.evaluate(()=>{
  const execute=chrome.scripting.executeScript.bind(chrome.scripting);let calls=0;
  chrome.scripting.executeScript=async options=>{
   if(++calls===2)throw Error('Synthetic transfer failure');
   return execute(options);
  };
 });
 const tabs=[];const navigate=p=>{tabs.push(p);void p.goto('https://calc.apacrs.org/barrett_universal2105/');};ctx.on('page',navigate);
 await page.locator('[data-eye=OU]').click();await page.waitForFunction(()=>!document.querySelector('#retry').hidden,null,{timeout:25000});
 assert.match(await page.locator('#status').textContent(),/1 filled; 3 remaining/);
 await page.locator('#retry').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Filled 3 official'),{},{timeout:25000});ctx.off('page',navigate);
 const failed=tabs.splice(1,1)[0];await failed.close();
 assert.equal(tabs.length,4);for(const [i,t] of tabs.entries()){assert.equal(await t.locator('#MainContent_PatientName').inputValue(),'Edited');assert.equal(await t.locator('#MainContent_PatientNo').inputValue(),'001234');assert.equal(await t.locator('#MainContent_DoctorName').inputValue(),'Manual Physician');assert.equal(Number(await t.locator('#MainContent_Aconstant').inputValue()),[119.3,119.3,115.4,115.4][i]);for(const suffix of ['', '0'])assert.equal(Number(await t.locator('#MainContent_Refraction'+suffix).inputValue()),[-0.5,0,-0.5,0][i]);assert.equal(await t.evaluate(()=>window.submits),0);}
 assert.equal(await page.locator('#completed button').count(),5);
 const previousTabs=ctx.pages().length;
 await page.locator('[data-eye=OU]').click();
 assert.match(await page.locator('#status').textContent(),/already open/);
 assert.equal(ctx.pages().length,previousTabs);
 await page.getByText('Recognition improvements',{exact:true}).click();
 await page.locator('#save-corrections').check();
 await page.locator('[data-side=OD] [data-field=k1]').fill('43.50');
 await page.locator('[data-side=OD] [data-field=k1]').blur();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('barrett-ocr-corrections-v1')));
 assert.ok(saved.examples.some(e=>e.key==='k1'&&e.corrected==='43.50'));
 assert.doesNotMatch(JSON.stringify(saved),/Manual Physician|Edited|001234|originalLine|sourceId/);
 const download=page.waitForEvent('download');await page.locator('#export-corrections').click();assert.equal((await download).suggestedFilename(),'ocr-corrections.json');

 await page.locator('#id').fill('');
 await page.locator('[data-side=OD] [data-field=acd]').fill('');
 await page.locator('#file').setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:png});
 await page.waitForFunction(()=>!document.querySelector('#file').disabled);
 assert.equal(await page.locator('[data-side=OD] [data-field=k1]').inputValue(),'43.50');
 assert.equal(await page.locator('#name').inputValue(),'Edited');
 assert.equal(await page.locator('#id').inputValue(),'');
 assert.equal(await page.locator('[data-side=OD] [data-field=acd]').inputValue(),'');
 assert.ok(await page.locator('#include-identity').isChecked());
 assert.equal(await page.locator('#extra-targets').inputValue(),'-0.5, 0, 0.00');
 assert.ok(await page.locator('[data-alt="Alcon ACIOL (size by WTW)"]').isChecked());
 assert.equal(await page.locator('#completed button').count(),5);
 await page.locator('[data-accept-eye=OD][data-accept-key=k1]').click();
 assert.equal(await page.locator('[data-side=OD] [data-field=k1]').inputValue(),'43.25');
 await page.locator('[data-source-eye=OD][data-source-key=k1]').click();
 await page.locator('#source-dialog').waitFor({state:'visible'});
 await page.locator('#close-source').click();
 await page.locator('#clear').click();assert.equal(await page.locator('[data-side=OD] [data-field=al]').inputValue(),'');assert.equal(await page.locator('#preview').isVisible(),false);
 // Exercise paste and drop with the same synthetic screenshot.
 for(const mode of ['paste','drop']){
  await page.evaluate(({base64,mode})=>{const data=new DataTransfer();data.items.add(new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],'synthetic.png',{type:'image/png'}));if(mode==='paste')document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));else document.querySelector('#drop').dispatchEvent(new DragEvent('drop',{dataTransfer:data,bubbles:true,cancelable:true}));},{base64:png.toString('base64'),mode});
  await page.waitForFunction(()=>!document.querySelector('#file').disabled);assert.equal(await page.locator('[data-side=OD] [data-field=k1]').inputValue(),'43.25');
 }
 const reopened=await ctx.newPage();await reopened.goto(`chrome-extension://${id}/import.html`);assert.equal(await reopened.locator('#save-corrections').isChecked(),true);assert.notEqual(await reopened.locator('#correction-count').textContent(),'0 saved examples');await reopened.close();
 await page.locator('#clear-corrections').click();assert.equal(await page.locator('#correction-count').textContent(),'0 saved examples');
 await testContributions(page,ctx,`chrome-extension://${id}/import.html`,png);
 console.log('PASS extension: OCR, readiness, preserved edits, source viewer, batch retry, additional calculations, identity transfer and new case');
}finally{await ctx.close();}
