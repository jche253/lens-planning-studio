import {mkdir,copyFile,writeFile} from 'node:fs/promises';
await mkdir('public/ocr/core',{recursive:true});await mkdir('public/ocr/lang',{recursive:true});
await copyFile('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
for(const name of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core.wasm.js','tesseract-core-simd.wasm.js'])await copyFile('node_modules/tesseract.js-core/'+name,'public/ocr/core/'+name);
const r=await fetch('https://tessdata.projectnaptha.com/4.0.0/eng.traineddata.gz');if(!r.ok)throw Error('Cannot fetch OCR language');await writeFile('public/ocr/lang/eng.traineddata.gz',new Uint8Array(await r.arrayBuffer()));
console.log('Local OCR assets ready');
