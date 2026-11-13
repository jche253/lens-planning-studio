import test from 'node:test';import assert from 'node:assert/strict';
import {detectAcdDefinition,annotateAcdDefinitions} from '../app/acd-definition.js';
import {blank,merge,change} from '../app/model.js';
test('explicit ACD endpoints only; ambiguous and absent evidence withheld',()=>{
 assert.equal(detectAcdDefinition('ACD: epithelium to anterior lens surface').value,'Epithelium to anterior lens');
 assert.equal(detectAcdDefinition('Anterior chamber depth: endothelium to anterior lens').value,'Endothelium to anterior lens');
 for(const text of ['ACD 3.26 mm','IOLMaster 700 ACD 3.26 mm','ACD: not epithelium to anterior lens','ACD: epithelium to anterior lens\nACD: endothelium to anterior lens'])assert.equal(detectAcdDefinition(text),null);
});
test('eye-specific definition follows imported measurement with requested default',()=>{
 const c=blank(),items=['OD','OS'].map(eye=>({eye,key:'acd',value:'3.26',method:'extracted'}));
 const annotated=annotateAcdDefinitions(items,{columns:[{eye:'OD',text:'ACD: epithelium to anterior lens'},{eye:'OS',text:'ACD 3.26 mm'}]});
 merge(c,annotated);assert.equal(c.eyes.OD.acdDefinition,'Epithelium to anterior lens');assert.equal(c.eyes.OS.acdDefinition,'Epithelium to anterior lens');
 change(c,'OD','acd','3.3');assert.equal(c.eyes.OD.acdDefinition,'Epithelium to anterior lens');
 const scoped=annotateAcdDefinitions(items,{text:'OD\nACD: endothelium to anterior lens\nOS\nACD 3.26 mm'});
 assert.equal(scoped[0].source.acdDefinition.value,'Endothelium to anterior lens');assert.equal(scoped[1].source.acdDefinition,null);
});

test('default is epithelium; explicit report and manual selections take precedence',()=>{
 const c=blank();assert.equal(c.eyes.OD.acdDefinition,'Epithelium to anterior lens');assert.equal(c.eyes.OS.acdDefinition,'Epithelium to anterior lens');
 change(c,'OD','acd','3.2','extracted',{acdDefinition:{value:'Endothelium to anterior lens',evidence:'ACD: endothelium to anterior lens'}});
 assert.equal(c.eyes.OD.acdDefinition,'Endothelium to anterior lens');
 change(c,'OD','acd','3.3');assert.equal(c.eyes.OD.acdDefinition,'Endothelium to anterior lens');
 c.eyes.OD.acdDefinition='Unknown';change(c,'OD','acd','3.4');assert.equal(c.eyes.OD.acdDefinition,'Unknown');
});
