import {build} from 'vite';
import {cp,mkdir} from 'node:fs/promises';
await build({configFile:false,publicDir:false,build:{outDir:'extension/barrett/ui',emptyOutDir:true,lib:{entry:'extension/barrett/importer.js',formats:['es'],fileName:()=> 'importer.js'}}});
await mkdir('extension/barrett/ocr',{recursive:true});
await cp('public/ocr','extension/barrett/ocr',{recursive:true});
console.log('Standalone extension ready: load or reload extension/barrett in Chrome.');
