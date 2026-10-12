import test from 'node:test';import assert from 'node:assert/strict';
import {opticalModel,handoffText} from '../app/formulas.js';
import {sample,calculate,change} from '../app/model.js';
test('SRK/T reproduces independent NIDEK printed examples p157',()=>{for(const [al,expected]of [[21.99,23.87],[22,23.84]]){const m=opticalModel({formula:'SRK/T',al,k1:45,k2:45,constant:116.5});assert.equal(m.power(-2).toFixed(2),expected.toFixed(2));}});
test('Holladay and SRK/T vergence agree with independent optical transfer calculation',()=>{
 for(const formula of ['SRK/T','Holladay 1'])for(const al of [20,24.2,24.2001,28,32])for(const k of [35,43,55])for(const target of [-3,0,2]){
  const m=opticalModel({formula,al,k1:k,k2:k,constant:formula==='SRK/T'?119:1.5});
  const cornea=(formula==='SRK/T'?.333:1/3)/(337.5/k/1000),incoming=target/(1-.012*target)+cornea;
  const independentlyComputed=1.336/((m.length-m.elp)/1000)-incoming/(1-m.elp/1000*incoming/1.336);
  assert.ok(Math.abs(m.power(target)-independentlyComputed)<1e-8);
  assert.ok(Math.abs(m.refraction(m.power(target))-target)<1e-8);
  assert.ok(m.refraction(m.power(target)+.5)<target);
 }
});
test('default Barrett never falls back and handoff excludes identifiers',async()=>{const c=sample();c.patient.name='SECRET';c.patient.id='PRIVATE';for(const s of c.scenarios)s.constant='119.3';const r=await calculate(c);assert.equal(r.status,'unavailable');assert.ok(r.request.results.every(x=>x.status==='blocked'));assert.ok(!handoffText(c).includes('SECRET'));assert.ok(!handoffText(c).includes('PRIVATE'));});
test('local formulas require their own constants and preserve both-eye results',async()=>{const c=sample();c.formula='SRK/T';assert.equal((await calculate(c)).status,'unavailable');for(const s of c.scenarios)s.constant='119.3';let r=await calculate(c);assert.equal(r.request.results.filter(x=>x.status==='research').length,2);c.snapshot=r.request;change(c,'OD','al','24.50');assert.equal(c.snapshot.stale,true);c.formula='Holladay 1';assert.equal((await calculate(c)).status,'unavailable');for(const s of c.scenarios)s.surgeonFactor='1.5';r=await calculate(c);assert.equal(r.request.results.filter(x=>x.status==='research').length,2);});
test('unsupported eyes, K, placement and adjustments are not assigned powers',async()=>{for(const modify of [c=>c.eyes.OD.type='Total keratometry',c=>c.eyes.OD.index='1.332',c=>c.scenarios[0].placement='Sulcus with optic capture',c=>c.scenarios[0].adjustment='1',c=>c.sourceObservations=[{eye:'OD',value:'Pseudophakic'}]]){const c=sample();c.formula='SRK/T';for(const s of c.scenarios)s.constant='119.3';modify(c);const r=await calculate(c);assert.equal(r.request.results[0].status,'blocked');assert.equal(r.request.results[0].continuous,undefined);assert.equal(r.request.results[1].status,'research');}});
test('invalid numerical inputs fail explicitly',()=>{for(const al of ['',null,'NaN',0,Infinity])assert.throws(()=>opticalModel({formula:'SRK/T',al,k1:43,k2:44,constant:119}));assert.throws(()=>opticalModel({formula:'Holladay 1',al:24,k1:43,k2:44,constant:119}));});
