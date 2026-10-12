import test from 'node:test';import assert from 'node:assert/strict';import {extractBiometricLayout} from '../app/biometric-layout.js';
test('pseudophakic source values remain observations without becoming ordinary LT inputs',()=>{
 const r=extractBiometricLayout([{eye:'OS',header:'OS',text:'LS: Pseudophakic\nLT 0.70 mm (!)',cells:{lt:{value:'0.70'}}}]);
 assert.equal(r.items.length,0);assert.equal(r.observations.length,3);assert.equal(r.observations[0].value,'Pseudophakic');assert.match(r.observations[1].value,/0.70 mm/);
});
test('spatial eye identity and standard K survive adjacent TK',()=>{
 const columns=['OS','OD'].map(eye=>({eye,header:eye,cells:{al:{value:eye==='OD'?'24.56':'24.83'},k1:{value:'41.80'},k2:{value:'42.23'}},text:'K1 41.80 D @ 80° TK1 41.83 D @ 87°\nK2 42.23 D @ 170° TK2 42.37 D @ 177°'}));
 const r=extractBiometricLayout(columns);assert.equal(r.items.find(i=>i.eye==='OS'&&i.key==='al').value,'24.83');assert.equal(r.items.find(i=>i.eye==='OD'&&i.key==='axis1').value,'80');assert.equal(r.items.find(i=>i.eye==='OD'&&i.key==='k1').value,'41.80');
});
test('lost decimal and out-of-range cells are withheld rather than repaired',()=>{
 const r=extractBiometricLayout([{eye:'OD',header:'OD',cells:{al:{value:'2456'},lt:{value:'37.9'}},text:'AL 24.56 mm (!)'}]);assert.equal(r.items.length,0);assert.equal(r.warnings.length,4);
});
