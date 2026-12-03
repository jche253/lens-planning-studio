import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
function backend(){
 const props=new Map(),folders=new Map();let access='PRIVATE',writes=0,activeEmail='jimmy.jim.hi@gmail.com';
 const owner={getEmail:()=> 'jimmy.jim.hi@gmail.com'};
 const folder={getSharingAccess:()=>access,getOwner:()=>owner,getEditors:()=>[],getViewers:()=>[],getFoldersByName:name=>({hasNext:()=>folders.has(name)}),createFolder(name){writes++;const child={files:[],createFile(...args){child.files.push(args);},setTrashed(){folders.delete(name);}};folders.set(name,child);return child;}};
 const context=vm.createContext({console:{log(){}},Utilities:{DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>[...createHash('sha256').update(s).digest()],base64Decode:s=>[...Buffer.from(s,'base64')],newBlob:(bytes,mime,name)=>({bytes,mime,name}),getUuid:randomUUID},Session:{getEffectiveUser:()=>owner,getActiveUser:()=>({getEmail:()=>activeEmail})},DriveApp:{Access:{PRIVATE:'PRIVATE'},getFolderById:()=>folder,getStorageLimit:()=>1000000000,getStorageUsed:()=>0},PropertiesService:{getScriptProperties:()=>({getProperties:()=>Object.fromEntries(props),deleteProperty:k=>props.delete(k),getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v),setProperties:o=>Object.entries(o).forEach(([k,v])=>props.set(k,v))})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})}});
 context.ContentService={MimeType:{JSON:'application/json'},createTextOutput:text=>({text,setMimeType(mime){this.mime=mime;return this;}})};
 vm.runInContext(readFileSync('backend/google-drive/Code.gs','utf8'),context);
 const token='a'.repeat(64),inviteKey='INVITE_'+createHash('sha256').update(token).digest('hex');
 props.set('ENABLED','true');props.set('FOLDER_ID','test');props.set(inviteKey,JSON.stringify({label:'tester',expires:Date.now()+100000,day:'',count:0}));
 const bytes=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);
 const request=()=>({token,attested:true,requestId:randomUUID(),image:{mime:'image/png',base64:bytes.toString('base64')},layout:'Lenstar',values:{OD:{al:'24.12',k1:'43.25'},OS:{k2:'44.10'}}});
 return {post:context.doPost,initialize:context.initializeOwner,issueInvite:context.issueOwnerInvite,setActiveEmail:v=>activeEmail=v,upload:context.uploadContribution,props,folders,request,inviteKey,setAccess:v=>access=v,get writes(){return writes;}};
}
test('cloud enrollment requires opt-in, issues a usable upload credential and bounds issuance',()=>{
 const b=backend();
 const register=(extra={})=>JSON.parse(b.post({postData:{contents:JSON.stringify({action:'register',optIn:true,...extra})}}).text);
 assert.equal(register().ok,false);
 b.props.set('AUTO_ENROLL','true');
 assert.equal(register({optIn:false}).ok,false);
 assert.equal(register({image:'unexpected'}).ok,false);
 const first=register();
 assert.match(first.label,/^contributor-/);
 assert.equal(b.writes,0);
 assert.equal(b.upload({...b.request(),token:first.token}).ok,true);
 assert.equal(JSON.parse([...b.folders.values()][0].files[1][1]).contributor,first.label);
 for(let i=1;i<10;i++)assert.equal(register().ok,true);
 assert.equal(register().ok,false);
});
test('Drive uploads require an enabled endpoint, valid invite and explicit attestation',()=>{
 const b=backend();assert.equal(b.upload({...b.request(),attested:false}).ok,false);assert.equal(b.upload({...b.request(),token:'b'.repeat(64)}).ok,false);
 b.props.set('ENABLED','false');assert.equal(b.upload(b.request()).ok,false);assert.equal(b.writes,0);
});
test('Drive upload allowlists metadata and returns a receipt without file access',()=>{
 const b=backend(),r=b.request();r.patientName='DO NOT SAVE';r.filename='patient-name.png';
 const result=b.upload(r);assert.equal(result.ok,true);assert.deepEqual(Object.keys(result),['ok','receipt']);
 const files=[...b.folders.values()][0].files;assert.equal(files[0][0].name,'measurement.png');
 const metadata=JSON.parse(files[1][1]);assert.equal(metadata.values.OD.al,'24.12');assert.doesNotMatch(files[1][1],/DO NOT SAVE|patientName|filename|token/);
 assert.equal(b.upload(r).receipt,result.receipt);assert.equal(b.writes,1);
});
test('Drive upload rejects malformed data, shared folders and revoked invites',()=>{
 const b=backend();const r=b.request();r.values.OD.al='patient';assert.equal(b.upload(r).ok,false);
 assert.equal(b.upload({...b.request(),image:{mime:'image/png',base64:'PHI'}}).ok,false);
 b.setAccess('ANYONE');assert.equal(b.upload(b.request()).ok,false);b.setAccess('PRIVATE');
 b.props.delete(b.inviteKey);assert.equal(b.upload(b.request()).ok,false);assert.equal(b.writes,0);
});
test('Drive upload applies contributor quotas and total storage ceiling',()=>{
 const b=backend();for(let i=0;i<10;i++)assert.equal(b.upload(b.request()).ok,true);
 assert.match(b.upload(b.request()).error,/limit/);
 const c=backend();c.props.set('TOTAL_BYTES',String(200*1024*1024));assert.match(c.upload(c.request()).error,/limit/);assert.equal(c.writes,0);
});

test('editor entry points reject contributors and anonymous users',()=>{
 const b=backend();
 for(const email of ['', 'contributor@example.com']){b.setActiveEmail(email);assert.throws(()=>b.initialize(),/Owner sign-in/);assert.throws(()=>b.issueInvite(),/Owner sign-in/);}
 assert.equal(b.writes,0);
});

test('extension POST uses the same authorization and validation as the portal',()=>{
 const b=backend();
 for(const contents of ['{','x'.repeat(2900001),JSON.stringify({...b.request(),token:'b'.repeat(64)}),JSON.stringify({...b.request(),attested:false})]){
  const response=b.post({postData:{contents}});assert.equal(response.mime,'application/json');assert.equal(JSON.parse(response.text).ok,false);
 }
 assert.equal(b.writes,0);
 const request=b.request(),post=()=>JSON.parse(b.post({postData:{contents:JSON.stringify(request)}}).text);
 const first=post();assert.equal(first.ok,true);assert.equal(post().receipt,first.receipt);assert.equal(b.writes,1);
 assert.doesNotMatch(JSON.stringify(first),/token|google|INVITE|test/);
});
