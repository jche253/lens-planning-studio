import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,requestSnapshot} from '../app/model.js';
import {autofillPayload,bilateralPayload,barrettCatalog} from '../app/barrett-autofill.js';
import {validatePayload,allowedApp} from '../extension/barrett/protocol.js';
function ready(){const c=sample();for(const e of Object.values(c.eyes))e.acdDefinition='Epithelium to anterior lens';for(const s of c.scenarios)s.constant='119.1';return c;}
test('autofill carries only the selected scenario, preserves blank and zero, strips identifiers',()=>{
 const c=ready();c.patient.name='SECRET';c.patient.id='SECRET';c.scenarios[1].constant='118.7';c.scenarios[1].target='0';c.eyes.OS.fields.lt.value='';
 const p=autofillPayload(c,c.scenarios[1].id);assert.equal(p.eye,'OS');assert.equal(p.constant,'118.7');assert.equal(p.target,'0');assert.equal(p.lt,'');assert.equal(p.al,'24.08');assert.ok(!JSON.stringify(p).includes('SECRET'));
 assert.ok(!('patient' in validatePayload({...p,patient:'SECRET'})));
});
test('unsupported or ambiguous measurement/placement inputs are blocked',()=>{
 for(const mutate of [c=>c.eyes.OD.acdDefinition='Unknown',c=>c.eyes.OD.type='Total keratometry',c=>c.scenarios[0].placement='Sulcus without optic capture',c=>c.eyes.OD.fields.al.value='39',c=>c.scenarios[0].target='-11',c=>c.eyes.OD.enabled=false,c=>c.scenarios[0].adjustment='1']){const c=ready();mutate(c);assert.throws(()=>autofillPayload(c,c.scenarios[0].id));}
 const c=ready();c.eyes.OD.fields.acd.value='';c.eyes.OD.acdDefinition='Unknown';assert.equal(autofillPayload(c,c.scenarios[0].id).acd,'');
});
test('extension restricts requests to exact local origins and validates numeric inputs again',()=>{
 assert.ok(allowedApp('http://127.0.0.1:5180/'));assert.ok(allowedApp('http://localhost:5173/'));
 for(const url of ['https://example.com/','http://127.0.0.1:8080/','http://localhost.evil:5180/','http://127.0.0.1:5180/other'])assert.equal(allowedApp(url),false);
 const c=ready(),p=autofillPayload(c,c.scenarios[0].id);
 for(const value of ['',' ','NaN','Infinity','119<script>'])assert.throws(()=>validatePayload({...p,constant:value}));
 assert.throws(()=>validatePayload({...p,eye:'OU'}));assert.throws(()=>validatePayload({...p,k1:'50',k2:'40'}));
});

test('stored optical default, overrides and bilateral shared settings',()=>{
 const c=ready();for(const s of c.scenarios)s.constant='';
 const p=bilateralPayload(c);assert.equal(p.eyes[0].constant,'119.3');assert.equal(p.eyes[1].al,'24.08');
 c.scenarios[0].constant='119.1';assert.equal(autofillPayload(c,c.scenarios[0].id).constant,'119.1');assert.throws(()=>bilateralPayload(c),/shares/);
 c.scenarios[1].constant='119.1';assert.equal(bilateralPayload(c).eye,'OU');
 c.eyes.OS.index='1.332';assert.throws(()=>bilateralPayload(c),/shares/);
 c.eyes.OS.index='1.3375';c.eyes.OS.enabled=false;assert.throws(()=>bilateralPayload(c),/OS/);
 c.eyes.OS.enabled=true;c.scenarios[0].constant='';c.scenarios[0].lens='Unknown';assert.throws(()=>autofillPayload(c,c.scenarios[0].id));
});

test('lens-status notes do not block or modify reviewed OD, OS or OU values',()=>{
 for(const status of ['Aphakic','Pseudophakic']){
  const c=ready();c.sourceObservations=[{eye:'OS',value:status}];c.eyes.OS.fields.acd.value='';c.eyes.OS.fields.lt.value='';
  const od=autofillPayload(c,c.scenarios[0].id),os=autofillPayload(c,c.scenarios[1].id);
  assert.equal(od.al,'24.12');assert.equal(os.al,'24.08');assert.equal(os.acd,'');assert.equal(os.lt,'');
  assert.deepEqual(bilateralPayload(c).eyes,[od,os]);assert.equal(c.sourceObservations[0].value,status);
 }
});

test('Barrett catalog optical references, manual-only model and Sensar variants',()=>{
 const expected={'CT LUCIA 602':'118.4','Akreos AO60':'118.5',LI61AO:'118.7','Sensar AR40e':'118.7',MA60AC:'119.2','TECNIS DIB00':'119.3',SN60WF:'119.0',CC60WF:null,'enVista MX60E':'119.1',CNA0T0:'119.1','Alcon ACIOL (size by WTW)':'115.3'};
 assert.deepEqual(barrettCatalog.map(l=>l.model).sort(),Object.keys(expected).sort());
 const c=ready(),s=c.scenarios[0];s.constant='';
 for(const [model,value] of Object.entries(expected)){
  s.lens=model;if(model.startsWith('Alcon ACIOL'))s.placement='Anterior chamber IOL';c.eyes.OD.fields.wtw.value='11.6';
  if(value===null)assert.throws(()=>autofillPayload(c,s.id),/constant/);
  else assert.equal(autofillPayload(c,s.id).constant,value);
 }
 s.placement='In the capsular bag';s.lens='Sensar AR40E';c.scenarios[1].lens='Sensar AR40e';c.scenarios[1].constant='';
 assert.equal(bilateralPayload(c).eyes[0].constant,'118.7');
 for(const lens of ['MTA2U0','MTA3U0','MTA4U0','MTA5U0','MTA6U0','MTA7U0']){
  for(const eye of c.scenarios)Object.assign(eye,{lens,constant:'115.4',placement:'Anterior chamber IOL'});
  assert.deepEqual(bilateralPayload(c).eyes.map(e=>[e.lens,e.constant]),[[lens,'115.4'],[lens,'115.4']]);
  for(const eye of c.scenarios)eye.constant='';
  assert.deepEqual(bilateralPayload(c).eyes.map(e=>e.constant),['115.3','115.3']);
  s.placement='In the capsular bag';assert.throws(()=>autofillPayload(c,s.id),/placement/);
 }
});

test('Barrett data transfer is independent of recorded refractive history',()=>{
 const c=ready(),expected=bilateralPayload(c);
 for(const history of ['LVC: Untreated','No prior refractive surgery','Prior LASIK']){
  c.patient.history=history;
  assert.deepEqual(bilateralPayload(c),expected);
  assert.equal(requestSnapshot(c).patient.history,history);
 }
});

test('automatic ACIOL resolves current WTW for each transfer',()=>{
 const c=ready();
 for(const s of c.scenarios)Object.assign(s,{lens:'Alcon ACIOL (size by WTW)',placement:'Anterior chamber IOL'});
 c.eyes.OD.fields.wtw.value='11.6';c.eyes.OS.fields.wtw.value='11.8';
 assert.deepEqual(bilateralPayload(c).eyes.map(e=>e.lens),['MTA3U0','MTA3U0']);
 c.eyes.OS.fields.wtw.value='12.1';assert.throws(()=>bilateralPayload(c),/shares/);
 assert.equal(autofillPayload(c,c.scenarios[1].id).lens,'MTA4U0');
 c.eyes.OS.fields.wtw.value='';assert.throws(()=>autofillPayload(c,c.scenarios[1].id),/WTW/);
});
