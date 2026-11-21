import test from 'node:test';import assert from 'node:assert/strict';
import {blank,sample,change,merge,validateEye,requestSnapshot,calculate,fixture} from '../app/model.js';import {extractText,parseDictation} from '../app/extract.js';import {seal,unseal} from '../app/vault.js';import {ruleOf9s,sizing,mtaPickerSize} from '../app/placement.js';
test('explicit laterality and units populate shared editable form',()=>{const r=extractText('Biometry\nOD\nAxial length 25.71 mm\nK1 40.31 D\nK2 42.06 D\nOS\nAxial length 25.78 mm\nK1 40.16 D\nK2 42.03 D');const c=blank();assert.equal(r.items.length,6);merge(c,r.items);assert.equal(c.eyes.OD.fields.al.value,'25.71');assert.equal(c.eyes.OS.fields.k2.value,'42.03');assert.equal(c.eyes.OD.fields.acd.value,'');assert.equal(c.eyes.OS.confirmed,false);});
test('no laterality from bilateral columns or position',()=>{assert.equal(extractText('OD OS\nAL 25.71 mm 25.78 mm').items.length,0);assert.equal(extractText('AL 24.00 mm').items.length,0);});
test('repeated readings and nonstandard keratometry withheld',()=>{assert.equal(extractText('OD\nAL 24 mm\nAL 25 mm').items.length,0);assert.equal(extractText('OD\nTotal keratometry\nK1 43 D').items.length,0);});
test('units and decimal ambiguities never corrected',()=>{assert.equal(extractText('OD\nAL 24,12 mm\nK1 43').items.length,0);});
test('manual conflicts never overwritten',()=>{const c=blank();change(c,'OD','al','24.00');const f=merge(c,[{eye:'OD',key:'al',value:'25.00'}]);assert.equal(f.length,1);assert.equal(c.eyes.OD.fields.al.value,'24.00');});
test('dictated correction shares model and invalidates',()=>{const c=sample();for(const e of Object.values(c.eyes))e.confirmed=true;c.snapshot=requestSnapshot(c);const items=parseDictation('OD axial length 24.25 mm');assert.equal(merge(c,items).length,1);change(c,'OD','al','24.25','dictated');assert.equal(c.snapshot.stale,true);assert.equal(c.eyes.OD.confirmed,false);});
test('calculation gets exact values without confirmation and never returns fabricated powers',async()=>{const c=sample();assert.equal(c.eyes.OD.confirmed,false);assert.equal(c.eyes.OS.confirmed,false);const r=await calculate(c);assert.equal(r.request.eyes.OD.fields.al.value,'24.12');assert.equal(r.status,'unavailable');assert.equal(r.powers,undefined);});
test('plausibility flags without correction',()=>{const c=blank();change(c,'OD','al','2.5');assert.ok(validateEye(c.eyes.OD).length);assert.equal(c.eyes.OD.fields.al.value,'2.5');});
test('authenticated vault round trip and tamper protection',async()=>{const c=sample();const v=await seal([c],'a sufficiently long secret');assert.ok(!JSON.stringify(v).includes('SYNTHETIC'));assert.deepEqual(await unseal(v,'a sufficiently long secret'),[c]);await assert.rejects(unseal(v,'an incorrect long secret'));v.ciphertext='AAAA'+v.ciphertext.slice(4);await assert.rejects(unseal(v,'a sufficiently long secret'));});
test('rule of 9s exact boundaries and inventory',()=>{const inventory=Array.from({length:81},(_,i)=>i*.5);for(const [b,a]of [[0,0],[9,0],[9.5,-.5],[18,-.5],[18.5,-1],[27,-1],[27.5,-1.5]])assert.equal(ruleOf9s(b,inventory).adjustment,a);assert.throws(()=>ruleOf9s(9.25,inventory));assert.throws(()=>ruleOf9s(-1,inventory));assert.throws(()=>ruleOf9s(18,[18]));assert.equal(ruleOf9s(18,inventory).predictedRefraction,null);});
test('Planning sizing uses the practice WTW table and documented measurement',()=>{const c=sample();assert.throws(()=>sizing(c.eyes.OD));Object.assign(c.eyes.OD,{wtwMethod:'Caliper',wtwAxis:'Horizontal'});c.eyes.OD.fields.wtw.value='11.8';assert.equal(sizing(c.eyes.OD).options[0].model,'MTA3U0');});
test('reference numerical audit explicitly blocked',()=>{assert.equal(fixture.OD.continuous,17.96);assert.equal(fixture.OS.refractions[3],-.58);});

test('WTW picker uses the practice table band per included eye',()=>{
 const {eyes}=blank();
 for(const [wtw,model] of [['11','MTA2U0'],['11.49','MTA2U0'],['11.5','MTA3U0'],['11.8','MTA3U0'],['11.99','MTA3U0'],['12','MTA4U0'],['12.49','MTA4U0'],['12.5','MTA5U0'],['12.99','MTA5U0'],['13','MTA6U0'],['13.49','MTA6U0'],['13.5','MTA7U0'],['13.9','MTA7U0'],['14',null],['10.99',null],['',null],['11 mm',null]]){
  for(const e of Object.values(eyes))e.fields.wtw.value=wtw;
  assert.equal(mtaPickerSize(eyes).model,model);
 }
 eyes.OD.fields.wtw.value='12.0';eyes.OS.fields.wtw.value='11.5';
 assert.equal(mtaPickerSize(eyes).model,null);
 eyes.OS.enabled=false;assert.equal(mtaPickerSize(eyes).model,'MTA4U0');
});
