import test from 'node:test';
import assert from 'node:assert/strict';
import {sample} from '../app/model.js';
import {autofillPayload} from '../app/barrett-autofill.js';
import {validatePayload,allowedApp} from '../extension/barrett/protocol.js';
function ready(){const c=sample();for(const e of Object.values(c.eyes))e.acdDefinition='Epithelium to anterior lens';for(const s of c.scenarios)s.constant='119.1';return c;}
test('autofill carries only the selected scenario, preserves blank and zero, strips identifiers',()=>{
 const c=ready();c.patient.name='SECRET';c.patient.id='SECRET';c.scenarios[1].constant='118.7';c.scenarios[1].target='0';c.eyes.OS.fields.lt.value='';
 const p=autofillPayload(c,c.scenarios[1].id);assert.equal(p.eye,'OS');assert.equal(p.constant,'118.7');assert.equal(p.target,'0');assert.equal(p.lt,'');assert.equal(p.al,'24.08');assert.ok(!JSON.stringify(p).includes('SECRET'));
 assert.ok(!('patient' in validatePayload({...p,patient:'SECRET'})));
});
test('unsupported or ambiguous measurement/placement/history inputs are blocked',()=>{
 for(const mutate of [c=>c.eyes.OD.acdDefinition='Unknown',c=>c.eyes.OD.type='Total keratometry',c=>c.scenarios[0].placement='Sulcus without optic capture',c=>c.scenarios[0].constant='',c=>c.eyes.OD.fields.al.value='39',c=>c.scenarios[0].target='-11',c=>c.patient.history='LASIK',c=>c.eyes.OD.enabled=false,c=>c.scenarios[0].adjustment='1']){const c=ready();mutate(c);assert.throws(()=>autofillPayload(c,c.scenarios[0].id));}
 const c=ready();c.eyes.OD.fields.acd.value='';c.eyes.OD.acdDefinition='Unknown';assert.equal(autofillPayload(c,c.scenarios[0].id).acd,'');
});
test('extension restricts requests to exact local origins and validates numeric inputs again',()=>{
 assert.ok(allowedApp('http://127.0.0.1:5180/'));assert.ok(allowedApp('http://localhost:5173/'));
 for(const url of ['https://example.com/','http://127.0.0.1:8080/','http://localhost.evil:5180/','http://127.0.0.1:5180/other'])assert.equal(allowedApp(url),false);
 const c=ready(),p=autofillPayload(c,c.scenarios[0].id);
 for(const value of ['',' ','NaN','Infinity','119<script>'])assert.throws(()=>validatePayload({...p,constant:value}));
 assert.throws(()=>validatePayload({...p,eye:'OU'}));assert.throws(()=>validatePayload({...p,k1:'50',k2:'40'}));
});
