import test from 'node:test';
import assert from 'node:assert/strict';
import {extractText} from '../app/extract.js';
import {blank,sample,mergePatient,changePatient,requestSnapshot,validateEye} from '../app/model.js';
test('device header labels without colons and operator boundaries are recognized',()=>{
 const r=extractText('Patient EXAMPLE, TEST\nPatient 1D 000123\nPhysician Dr Sample Operator Administrator');
 assert.deepEqual(r.identity,{name:'EXAMPLE',id:'000123',surgeon:'Dr Sample'});
});
test('same-line patient and surgeon labels remain separate and IDs retain zeros',()=>{
 const r=extractText("Surgeon: Dr. Lin Patient: O'Neill, Sam ID: 000042 Date: 2026-10-12");
 assert.deepEqual(r.identity,{surgeon:'Dr. Lin',name:"O'Neill",id:'000042'});
});
test('PDF-style label/value line breaks populate all three case fields',()=>{
 const r=extractText('Doctor Name\nTaylor\nPatient Name\nSmith\nPatient ID\n001234\nMeasurements:\nOD');
 const c=blank();assert.deepEqual(mergePatient(c,r.identity,r.identityProvenance),[]);
 assert.equal(c.patient.name,'Smith');assert.equal(c.patient.id,'001234');assert.equal(c.patient.surgeon,'Taylor');assert.equal(c.patientMeta.name.method,'extracted');
});
test('explicit compound last names preserved; unordered full names are not guessed',()=>{
 assert.equal(extractText('Patient Last Name: de la Cruz\nMRN: AB-007\nPhysician: Dr Rao').identity.name,'de la Cruz');
 const r=extractText('Patient Name: Jane Mary Smith\nPatient ID: 12');assert.equal(r.identity.name,undefined);assert.equal(r.identity.id,'12');assert.ok(r.warnings.some(w=>w.includes('surname order')));
});
test('conflicting identity readings withheld and existing manual surgeon not overwritten',()=>{
 assert.equal(extractText('Surname: Smith\nSurname: Jones').identity.name,undefined);
 const c=sample();changePatient(c,'surgeon','Manual doctor');c.snapshot=requestSnapshot(c);
 const conflicts=mergePatient(c,{surgeon:'Extracted doctor'},{surgeon:{method:'extracted',original:'Extracted doctor',source:{file:'synthetic.png'}}});
 assert.equal(conflicts.length,1);assert.equal(c.patient.surgeon,'Manual doctor');changePatient(c,'surgeon',conflicts[0].value,conflicts[0].metadata);assert.equal(c.snapshot.stale,true);assert.equal(c.patientMeta.surgeon.history.at(-1).value,'Manual doctor');
});
test('direct planning creates both eye scenarios without marking confirmation',()=>{
 const c=sample();assert.deepEqual(c.scenarios.map(s=>s.eye),['OD','OS']);assert.equal(c.eyes.OD.confirmed,false);assert.equal(c.eyes.OS.confirmed,false);
 const s=requestSnapshot(c);assert.equal(s.reviewPolicy,'direct-planning');assert.equal(s.eyes.OD.confirmed,false);c.eyes.OS.fields.al.value='';assert.ok(validateEye(c.eyes.OS).length);assert.throws(()=>requestSnapshot(c));
});
