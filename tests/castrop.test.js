import test from 'node:test';
import assert from 'node:assert/strict';
import {castropModel,castropProfile} from '../app/castrop.js';
import {sample,calculate,catalog,change} from '../app/model.js';
import {validateRecords} from '../app/records.js';
import {constantReferences,castropReferences} from '../app/lens-constants.js';
import {makePDF} from '../app/report.js';
const inputs={al:24,k1:43,k2:44,acd:3.2,lt:4.5,C:.36,H:.5,R:-.45,cct:550,elpAlBasis:'Measured AL'};
// Independent height/reduced-angle ray trace, not the engine's vergence solver.
function trace(a,power,target){
 const radius=(337.5/a.k1+337.5/a.k2)/2000,posterior=.84*radius,n=1.336,nc=1.376;
 const front=.376/radius,back=-.04/posterior,cornea=front+back-(a.cct/1e6)/nc*front*back;
 const al=(1.23854+.95855*a.al-.05467*a.lt)/1000;
 const d=(.045*(a.elpAlBasis==='Measured AL'?a.al:al*1000)+.761*a.acd-.042*radius*1000+a.C*a.lt+a.H)/1000;
 let y=1,u=-(target-a.R);
 y+=.012*u;u-=cornea*y;y+=d/n*u;u-=power*y;y+=(al-d)/n*u;
 return y;
}
test('Castrop power satisfies independent ray trace for both AL interpretations',()=>{
 for(const al of [20,24,30])for(const k1 of [35,43,50])for(const target of [-3,0,2])for(const elpAlBasis of ['Measured AL','Cooke-transformed AL']){
  const a={...inputs,al,k1,k2:k1+1,elpAlBasis},m=castropModel(a);
  const y0=trace(a,0,target),y1=trace(a,1,target),independent=-y0/(y1-y0);
  assert.ok(Math.abs(m.power(target)-independent)<1e-9);
  assert.ok(Math.abs(trace(a,m.power(target),target))<1e-10);
  assert.ok(Math.abs(m.refraction(m.power(target))-target)<1e-9);
  assert.ok(m.refraction(m.power(target)+.5)<target);
 }
});
test('Castrop requires all constants including explicit zero H/R; models only missing CCT',()=>{
 for(const key of ['C','H','R','acd','lt','elpAlBasis'])for(const invalid of ['',undefined,'NaN'])assert.throws(()=>castropModel({...inputs,[key]:invalid}));
 assert.ok(Number.isFinite(castropModel({...inputs,H:0,R:0}).power(0)));
 assert.equal(castropModel({...inputs,cct:''}).details.cct,500);
 assert.equal(castropModel({...inputs,cct:''}).details.cctModeled,true);
 assert.throws(()=>castropModel({...inputs,cct:0}));
 assert.throws(()=>castropModel({...inputs,H:20}));
 assert.throws(()=>castropModel({...inputs,k1:45,k2:40}));
});
function ready(){const c=sample();c.formula='Castrop';for(const e of Object.values(c.eyes))Object.assign(e,{acdDefinition:'Epithelium to anterior lens',castropAlType:'Traditional optical AL',castropElpAlBasis:'Measured AL'});for(const s of c.scenarios)Object.assign(s,{castropC:'.36',castropH:'.5',castropR:'-.45',castropProfile});return c;}
test('bilateral research results, snapshot provenance, PDF and vault round trip',async()=>{
 const c=ready(),r=await calculate(c);assert.equal(r.request.results.filter(r=>r.status==='research').length,2);
 assert.deepEqual(r.request.results[0].constants,{C:.36,H:.5,R:-.45});
 assert.equal(r.request.results[0].details.elpAlBasis,'Measured AL');
 c.snapshot=r.request;assert.equal(validateRecords(JSON.parse(JSON.stringify([c])))[0].scenarios[0].castropH,'.5');
 for(const style of ['Modern comparison','Barrett-style layout'])assert.ok(makePDF(c.snapshot,style,'Letter').output('arraybuffer').byteLength>1000);
 change(c,'OD','lt','4.7');assert.equal(c.snapshot.stale,true);
});
test('unsupported and incomplete Castrop scenarios block one eye, with no fallback',async()=>{
 for(const modify of [c=>c.eyes.OD.fields.lt.value='',c=>c.eyes.OD.acdDefinition='Unknown',c=>c.eyes.OD.castropAlType='Segmental / already corrected AL',c=>c.eyes.OD.castropElpAlBasis='',c=>c.scenarios[0].castropProfile='',c=>c.scenarios[0].castropH='',c=>c.scenarios[0].placement='Scleral fixation / Yamane',c=>c.scenarios[0].lens='MTA4U0',c=>c.sourceObservations=[{eye:'OD',value:'Pseudophakic'}]]){
  const c=ready();modify(c);const r=await calculate(c);assert.equal(r.request.results[0].status,'blocked');assert.equal(r.request.results[0].continuous,undefined);assert.equal(r.request.results[1].status,'research');
 }
 const c=sample();c.formula='Castrop';for(const s of c.scenarios){s.lens='enVista MX60E';s.constant='119.1';}assert.equal((await calculate(c)).status,'unavailable');
});
test('new lenses and reference constants preserve exact model distinctions',()=>{
 for(const model of ['LI61AO','Akreos AO60'])assert.ok(catalog.some(l=>l.model===model));
 assert.ok(constantReferences.LI61AO.values.some(([label,value])=>label.includes('Optical biometry')&&value==='118.7'));
 assert.equal(castropReferences['enVista MX60E'].versionCompatibility,'unverified');
 assert.equal(castropReferences['TECNIS DIB00'],undefined);
 assert.ok(constantReferences.CC60WF.values[0][0].includes('not verified SRK/T'));
});
