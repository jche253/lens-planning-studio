import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,change,validateEye,requestSnapshot} from '../app/model.js';
import {makePDF} from '../app/report.js';
test('both eyes can be confirmed and snapshotted with optional biometry blank',()=>{
  const c=blank();for(const eye of ['OD','OS']){for(const [key,value]of Object.entries({al:'24.12',k1:'43.25',k2:'44.10'}))change(c,eye,key,value);assert.deepEqual(validateEye(c.eyes[eye]),[]);c.eyes[eye].confirmed=true;}
  const snapshot=requestSnapshot(c);for(const eye of ['OD','OS'])for(const key of ['axis1','axis2','lt','wtw'])assert.equal(snapshot.eyes[eye].fields[key].value,'');
  c.patient.date='2020-02-03';const report=makePDF(requestSnapshot(c)).output();assert.ok(!report.includes('2020-02-03'));assert.ok(!report.includes('Examination:'));
});
