import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {fillOfficialForm} from '../extension/barrett/fill.js';
import {validatePayload,allowedApp,officialURL} from '../extension/barrett/protocol.js';
// Independently named fixture mirrors the visible provider controls inspected 2026-10-13.
// No provider scripts, copyrighted calculator code or actual calculations are used.
const names=['Axlength','MeasuredK1','MeasuredK2','OpticalACD','Refraction','LensThickness','WTW'];
const fixture='<html><body><form>'+names.flatMap(n=>[n,n+'0']).concat(['DoctorName','PatientName','PatientNo','LensFactor','Aconstant']).map(n=>`<input id="MainContent_${n}" value="${n.startsWith('Refraction')?'0':''}">`).join('')+'<select id="MainContent_IOLModel"><option>Personal Constant</option></select><input type="radio" name="index" id="MainContent_RadioButtonList1_0" value="337.5" checked><input type="radio" name="index" id="MainContent_RadioButtonList1_1" value="332"><input type="submit" id="MainContent_Button1" value="Calculate"></form><script>document.querySelector("form").onsubmit=e=>{e.preventDefault();document.getElementById("MainContent_Button1").value="View Formula";const a=document.createElement("a");a.href="#universal";a.textContent="Universal Formula";a.onclick=()=>document.body.dataset.formulaOpened="true";document.body.append(a);};</script></body></html>';
const b=await chromium.launch({channel:'msedge'});
try{
 const p=await b.newPage();let submissions=0;
 await p.route('https://calc.apacrs.org/**',route=>{if(route.request().method()!=='GET')submissions++;return route.fulfill({contentType:'text/html',body:fixture});});
 const payload={version:1,eye:'OS',lens:'Synthetic lens',index:'1.332',constant:'118.7',target:'0',al:'24.08',k1:'43.25',k2:'44.1',acd:'3.2',lt:'',wtw:'11.8'};
 for(const eye of ['OD','OS']){
  await p.goto(officialURL);await p.evaluate(()=>{window.events=0;document.addEventListener('change',()=>window.events++);document.addEventListener('submit',e=>{e.preventDefault();window.events++;});});
  assert.deepEqual(await p.evaluate(fillOfficialForm,{...payload,eye}),{ok:true});
  const suffix=eye==='OS'?'0':'',other=eye==='OS'?'':'0';
  assert.equal(await p.locator('#MainContent_Axlength'+suffix).inputValue(),'24.08');assert.equal(await p.locator('#MainContent_Axlength'+other).inputValue(),'');
  assert.equal(await p.locator('#MainContent_LensThickness'+suffix).inputValue(),'');assert.equal(await p.locator('#MainContent_Refraction'+suffix).inputValue(),'0');
  assert.equal(await p.locator('#MainContent_Aconstant').inputValue(),'118.7');assert.equal(await p.locator('#MainContent_LensFactor').inputValue(),'');
  assert.equal(await p.locator('#MainContent_RadioButtonList1_1').isChecked(),true);assert.equal(await p.evaluate(()=>window.events),0);
  assert.equal(await p.locator('#lens-autofill-review').count(),0);
  await assert.rejects(p.evaluate(fillOfficialForm,payload),/already contains data/);
 }
 await p.goto(officialURL);
 await p.evaluate(()=>{window.events=0;document.addEventListener('submit',e=>{e.preventDefault();window.events++;});document.addEventListener('change',()=>window.events++);});
 await p.evaluate(fillOfficialForm,validatePayload({version:2,eye:'OU',eyes:[{...payload,eye:'OD',al:'24.12'}, {...payload,eye:'OS',target:'-0.5'}]}));
 assert.equal(await p.locator('#MainContent_Axlength').inputValue(),'24.12');assert.equal(await p.locator('#MainContent_Axlength0').inputValue(),'24.08');assert.equal(await p.locator('#MainContent_Refraction0').inputValue(),'-0.5');assert.equal(await p.evaluate(()=>window.events),0);
 await p.goto(officialURL);await p.locator('#MainContent_WTW0').evaluate(el=>el.remove());await assert.rejects(p.evaluate(fillOfficialForm,payload),/changed or is not ready/);assert.equal(await p.locator('#MainContent_Aconstant').inputValue(),'');
 assert.equal(submissions,0);
 // Exercise the real worker with a controlled Chrome API, including sender checks.
 let onMessage,injections=0,opened=[];const updates=new Set();
 const chrome={action:{onClicked:{addListener:()=>{}}},runtime:{getURL:path=>'chrome-extension://test-extension/'+path,id:'test-extension',onMessage:{addListener:fn=>onMessage=fn}},tabs:{create:async o=>{opened.push(o.url);return {id:12};},get:async()=>({status:'complete',url:officialURL}),onUpdated:{addListener:fn=>updates.add(fn),removeListener:fn=>updates.delete(fn)}},scripting:{executeScript:async o=>{injections++;assert.equal(o.target.tabId,12);assert.equal(o.args[0].eye,'OS');return [{result:{ok:true}}];}}};
 const code=(await readFile(new URL('../extension/barrett/background.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
 vm.runInNewContext(code,{chrome,allowedApp,officialURL,validatePayload,fillOfficialForm,setTimeout,clearTimeout});
 const sender={id:'test-extension',frameId:0,url:'http://127.0.0.1:5180/'};
 assert.equal(onMessage({action:'fill',payload},{...sender,url:'https://evil.example/'},()=>assert.fail()),undefined);
 assert.equal((await new Promise(resolve=>onMessage({action:'fill',payload},sender,resolve))).ok,true);assert.equal(injections,1);assert.deepEqual(opened,[officialURL]);assert.equal(updates.size,0);
 const failure=await new Promise(resolve=>onMessage({action:'fill',payload:{...payload,constant:''}},sender,resolve));assert.equal(failure.ok,false);assert.equal(injections,1);
 console.log('PASS OD/OS mappings, K index, blank values, no Calculate/change events, no overwrite, changed form fails before writes, worker origin checks and cleanup');
}finally{await b.close();}

// Full app -> real isolated content script -> real MV3 worker -> fresh provider fixture.
const extensionPath=new URL('../extension/barrett/',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
console.log('Starting extension test');
const context=await chromium.launchPersistentContext(await mkdtemp(join(tmpdir(),'lens-barrett-test-')),{channel:'msedge',headless:true,args:[`--disable-extensions-except=${decodeURIComponent(extensionPath)}`,`--load-extension=${decodeURIComponent(extensionPath)}`]});
try{
 console.log('Extension context started');
 context.setDefaultTimeout(8000);context.on('page',p=>{p.on('pageerror',e=>console.log('Page error',e.message));});
 await context.route('https://calc.apacrs.org/**',route=>route.fulfill({contentType:'text/html',body:fixture}));
 // Delay navigation until Playwright has attached routing to the new tab. Without
 // this test-only interception, browser-initiated first requests can escape routing.
 const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');await worker.evaluate(()=>{const create=chrome.tabs.create.bind(chrome.tabs);chrome.tabs.create=options=>create({...options,url:'about:blank'});});
 const page=await context.newPage();await page.goto(process.env.TEST_URL||'http://127.0.0.1:5180/');
 console.log('App loaded');await page.locator('[data-action="sample"]').click();console.log('Sample loaded');
 await page.locator('details').filter({has:page.locator('[data-setting="acdDefinition"][data-eye="OD"]')}).locator('summary').click();
 await page.locator('[data-setting="acdDefinition"][data-eye="OD"]').selectOption('Epithelium to anterior lens');
 await page.locator('[data-action="Plan"]').first().click();
 await page.locator('details').filter({has:page.locator('[data-key="constant"]')}).first().locator('summary').click();await page.locator('[data-key="constant"]').first().fill('119.1');await page.locator('[data-key="constant"]').first().dispatchEvent('change');
 console.log('Scenario ready');const opened=context.waitForEvent('page',{timeout:10000});
 await page.locator('.scenario [data-action^="autofill:"]').first().click();const official=await opened;await official.goto(officialURL);
 try{await official.waitForFunction(()=>document.querySelector('#MainContent_Axlength')?.value==='24.12');}catch(e){console.log('Official URL',official.url(),'App status',await page.locator('.message').textContent(),'Body',(await official.content()).slice(0,900));throw e;}
 assert.equal(await official.locator('#MainContent_Axlength').inputValue(),'24.12');assert.equal(await official.locator('#MainContent_Axlength0').inputValue(),'');
 assert.equal(await official.locator('#MainContent_PatientName').inputValue(),'');
 await page.getByRole('status').filter({hasText:'Universal Formula opened'}).waitFor();
 await page.screenshot({path:'tmp/barrett-autofill-app.png',fullPage:true});
 await official.screenshot({path:'tmp/barrett-autofill-fixture.png',fullPage:true});
 await page.locator('[data-action="Review"]').first().click();
 await page.locator('details').filter({has:page.locator('[data-setting="acdDefinition"][data-eye="OS"]')}).locator('summary').click();
 await page.locator('[data-setting="acdDefinition"][data-eye="OS"]').selectOption('Epithelium to anterior lens');
 for(const button of await page.locator('[data-action^="use-optical:"]').all())await button.click();
 const bothOpened=context.waitForEvent('page');await page.locator('[data-action="autofill:OU"]').click();const both=await bothOpened;await both.goto(officialURL);
 await both.waitForFunction(()=>document.querySelector('#MainContent_Axlength0')?.value==='24.08');assert.equal(await both.locator('#MainContent_Axlength').inputValue(),'24.12');assert.equal(await both.locator('#MainContent_Axlength0').inputValue(),'24.08');assert.equal(await both.locator('#MainContent_Aconstant').inputValue(),'119.3');assert.equal(await both.locator('#MainContent_LensFactor').inputValue(),'');await page.getByRole('status').filter({hasText:'Universal Formula opened'}).waitFor();assert.equal(await both.locator('body').getAttribute('data-formula-opened'),'true');
 console.log('PASS real extension OU flow');
 console.log('PASS real extension and app one-click flow, isolated-world bridge, fresh tab, selected-eye values and success status (provider fixture, no live submission)');
}finally{await context.close();}
