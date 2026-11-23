import test from 'node:test';
import assert from 'node:assert/strict';
import {correctionExample,addCorrection} from '../app/ocr-corrections.js';
test('corrections allowlist numeric examples and handle manual additions',()=>{
 const example=correctionExample({key:'al',value:'24.50',source:{layout:'lenstar',originalText:'',name:'SECRET',originalLine:'SECRET',candidates:['24.5','SECRET']}});
 assert.deepEqual(example,{key:'al',layout:'lenstar',original:'',candidates:['24.5'],corrected:'24.50'});
 assert.equal(correctionExample({key:'id',value:'1234',source:{}}),null);
 assert.equal(correctionExample({key:'al',value:'2450',source:{}}),null);
 assert.equal(correctionExample({key:'al',value:'24.5',source:{originalText:'24.50'}}),null);
 assert.equal(addCorrection([example],example).length,1);
 assert.equal(addCorrection(Array.from({length:200},(_,i)=>({i})),example).length,200);
});
