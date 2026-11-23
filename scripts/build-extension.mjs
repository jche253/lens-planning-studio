import {build} from 'vite';
import {cp,mkdir,writeFile} from 'node:fs/promises';
await build({configFile:false,publicDir:false,build:{outDir:'extension/barrett/ui',emptyOutDir:true,lib:{entry:'extension/barrett/importer.js',formats:['es'],fileName:()=> 'importer.js'}}});
await writeFile('extension/barrett/ui/build-info.json',JSON.stringify({builtAt:new Date().toISOString()}));
await mkdir('extension/barrett/ocr',{recursive:true});
await cp('public/ocr','extension/barrett/ocr',{recursive:true});
console.log('Standalone extension ready: load or reload extension/barrett in Chrome.');
