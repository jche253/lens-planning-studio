import test from 'node:test';
import assert from 'node:assert/strict';
import {opticalConstantReference} from '../app/lens-constants.js';
test('exact-model optical references exclude ultrasound, nominal-only and study-only constants',()=>{
 assert.equal(opticalConstantReference('TECNIS DIB00').value,'119.3');
 assert.equal(opticalConstantReference('SN60WF').value,'119.0');
 for(const model of ['MTA3U0','CC60WF','Unknown'])assert.equal(opticalConstantReference(model),null);
 assert.ok(opticalConstantReference('TECNIS DIB00').source.startsWith('https://'));
});
