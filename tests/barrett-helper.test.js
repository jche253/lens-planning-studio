import test from 'node:test';
import assert from 'node:assert/strict';
import {helperPackets} from '../app/barrett-helper.js';
import {sample} from '../app/model.js';

test('helper allowlist excludes identifiers and free text, preserves missing and zero values',()=>{
 const c=sample();c.patient.name='PRIVATE';c.scenarios[0].assumption='PRIVATE';c.eyes.OD.fields.acd.value='';c.scenarios[0].target='0';
 const packets=helperPackets(c);assert.ok(!JSON.stringify(packets).includes('PRIVATE'));
 assert.equal(packets[0].rows.find(r=>r.label==='Optical ACD').value,'');
 assert.equal(packets[0].rows.find(r=>r.label==='Target refraction').value,'0');
 c.eyes.OS.enabled=false;assert.deepEqual(helperPackets(c).map(p=>p.eye),['OD']);
});
