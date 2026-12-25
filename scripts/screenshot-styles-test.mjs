import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const cases=[
 ['iolmaster-missing-od-al',['','43.54','44.20','22.69','43.73','44.42'],['3.15','5.56','12.0','3.19','4.71','12.1']],
 ['lenstar-radius',['27.82','42.77','43.65','27.93','43.40','43.66'],['3.99','4.22','12.72','3.71','4.46','12.86']],
 ['iolmaster-shifted',['23.63','43.48','43.73','23.70','43.54','43.73']],
 ['iolmaster-calculation',['23.63','43.48','43.73','23.70','43.54','43.73']],
 ['barrett-compact',['24.56','41.8','42.23','24.83','41.42','42.11']],
 ['barrett-large',['25.71','40.31','42.06','25.78','40.16','42.03']],
 ['lenstar',['21.85','45.22','45.68','22.04','45.20','45.40']],
 ['iolmaster',['21.84','44.86','45.69','22.03','45.13','45.60']],
 ['iolmaster-compact',['23.91','41.07','43.06','23.72','39.40','43.81']]
];
// Optional local reports remain outside the repository.
const extraCases=[
 [process.env.IOLMASTER_MISSING_AL,['','43.54','44.20','22.69','43.73','44.42'],['3.15','5.56','12.0','3.19','4.71','12.1']],
 [process.env.LENSTAR_RADIUS_REPORT,['27.82','42.77','43.65','27.93','43.40','43.66'],['3.99','4.22','12.72','3.71','4.46','12.86']]
].filter(([file])=>file);
const ext=resolve('extension/barrett');const ctx=await chromium.launchPersistentContext(await mkdtemp(join(tmpdir(),'barrett-styles-')),{channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
try{
 const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');const page=await ctx.newPage();await page.goto(`chrome-extension://${new URL(worker.url()).host}/import.html`);
 await page.locator('#contribution-auto').uncheck();
 for(const [name,expected,other] of (process.env.OCR_STRESS_ONLY?[]:cases)){await page.locator('#clear').click();await page.locator('#file').setInputFiles(resolve(`tests/fixtures/screenshot-styles/${name}.png`));await page.waitForFunction(()=>!document.querySelector('#file').disabled,null,{timeout:90000});
 const got=await page.locator('[data-field=al],[data-field=k1],[data-field=k2]').evaluateAll(xs=>xs.map(x=>x.value));assert.deepEqual(got,expected,name);if(other)assert.deepEqual(await page.locator('[data-field=acd],[data-field=lt],[data-field=wtw]').evaluateAll(xs=>xs.map(x=>x.value)),other,name+' remaining measurements');if(name==='iolmaster-shifted')assert.deepEqual(await page.locator('[data-field=lt]').evaluateAll(xs=>xs.map(x=>x.value)),['5.27','5.12']);if(name==='iolmaster-calculation'||name==='iolmaster-shifted')assert.deepEqual(await page.locator('[data-field=wtw]').evaluateAll(xs=>xs.map(x=>x.value)),['11.6','11.8']);if(name.startsWith('barrett'))assert.deepEqual(await page.locator('#surgeon,#name,#id').evaluateAll(xs=>xs.map(x=>x.value)),['Demo','Sample','123456']);console.log('PASS',name);}
 // Use the same reduced-resolution pixels on every browser and runner.
 for(const name of ['lenstar-radius','iolmaster-missing-od-al']){
  const expected=cases.find(c=>c[0]===name)[1];
  const original=await readFile(resolve(`tests/fixtures/screenshot-styles/${name}.png`));
  const reduced=await page.evaluate(resizeFixture, original.toString('base64'));
  await page.locator('#clear').click();
  await page.locator('#file').setInputFiles({name:name+'-reduced.png',mimeType:'image/png',buffer:Buffer.from(reduced,'base64')});
  await page.waitForFunction(()=>!document.querySelector('#file').disabled,null,{timeout:90000});
  const values=await page.locator('[data-field=al],[data-field=k1],[data-field=k2]').evaluateAll(xs=>xs.map(x=>x.value));
  // Blanks are acceptable under degradation; silently wrong populated values are not.
  values.forEach((value,i)=>{if(value)assert.equal(Number(value),Number(expected[i]),name+' reduced field '+i);});
  assert.ok(values.filter(Boolean).length>=4,`${name}: expected at least four reduced-resolution readings, got ${JSON.stringify(values)}`);
  if(name==='lenstar-radius')assert.deepEqual(values,expected,'Reduced Lenstar AL, K1 and K2 for both eyes');
  console.log('PASS',name,'90% resolution',values.filter(Boolean).length,'fields read');
 }
 for(const [file,expected,other] of extraCases){
  await page.locator('#clear').click();
  await page.locator('#file').setInputFiles(file);
  await page.waitForFunction(()=>!document.querySelector('#file').disabled,null,{timeout:90000});
  assert.deepEqual(await page.locator('[data-field=al],[data-field=k1],[data-field=k2]').evaluateAll(xs=>xs.map(x=>x.value)),expected);
  assert.deepEqual(await page.locator('[data-field=acd],[data-field=lt],[data-field=wtw]').evaluateAll(xs=>xs.map(x=>x.value)),other);
  console.log('PASS supplied layout and all biometry fields');
 }
}finally{await ctx.close();}

// Use bilinear interpolation at pixel centers so the OCR input does not depend
// on the renderer's choice of GPU or software downsampling.
async function resizeFixture(base64) {
 const image = new Image();
 image.src = 'data:image/png;base64,' + base64;
 await image.decode();
 const canvas = document.createElement('canvas');
 canvas.width = image.width;
 canvas.height = image.height;
 const context = canvas.getContext('2d', {willReadFrequently:true});
 context.drawImage(image, 0, 0);
 const source = context.getImageData(0, 0, image.width, image.height).data;
 canvas.width = Math.round(image.width * 0.9);
 canvas.height = Math.round(image.height * 0.9);
 const result = context.createImageData(canvas.width, canvas.height);
 for (let y = 0; y < canvas.height; y++) {
  const sy = (y + 0.5) * image.height / canvas.height - 0.5;
  const top = Math.floor(sy);
  const fy = sy - top;
  for (let x = 0; x < canvas.width; x++) {
   const sx = (x + 0.5) * image.width / canvas.width - 0.5;
   const left = Math.floor(sx);
   const fx = sx - left;
   const a = (top * image.width + left) * 4;
   const b = a + image.width * 4;
   for (let channel = 0; channel < 4; channel++) {
    const upper = source[a+channel] * (1-fx) + source[a+4+channel] * fx;
    const lower = source[b+channel] * (1-fx) + source[b+4+channel] * fx;
    result.data[(y * canvas.width + x) * 4 + channel] = Math.round(upper * (1-fy) + lower * fy);
   }
  }
 }
 context.putImageData(result, 0, 0);
 return canvas.toDataURL('image/png').split(',')[1];
}
