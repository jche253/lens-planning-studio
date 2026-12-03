// Synthetic or verified de-identified examples only. Not a PHI collection service.
const EXPECTED_OWNER = 'jimmy.jim.hi@gmail.com';
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
function doGet() {
 return HtmlService.createHtmlOutputFromFile('Index').setTitle('Contribute a biometry example');
}
// Extension POSTs use the same invite, attestation, quota and private-folder checks.
function doPost(event) {
 let result;
 try {
  const text = event && event.postData && event.postData.contents;
  if (typeof text !== 'string' || text.length > 2900000) throw Error('Invalid request.');
  const request = JSON.parse(text);
  result = request && request.action === 'register' ? registerContributor_(request) : uploadContribution(request);
 } catch { result = {ok:false,error:'Invalid request.'}; }
 return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
// Editor-only functions end in _: they cannot be called by google.script.run.
function setupOwner_() {
 if (Session.getEffectiveUser().getEmail() !== EXPECTED_OWNER) throw Error('Sign into the intended owner account.');
 const props = PropertiesService.getScriptProperties();
 if (props.getProperty('FOLDER_ID')) throw Error('Already configured. Existing folder retained.');
 const folder = DriveApp.createFolder('Barrett recognition contributions - private');
 props.setProperties({FOLDER_ID:folder.getId(), ENABLED:'false', TOTAL_BYTES:'0'});
 console.log('Private folder: ' + folder.getUrl());
}
function issueInvite_() {
 const props = PropertiesService.getScriptProperties();
 const label = props.getProperty('INVITE_LABEL');
 if (!/^[a-zA-Z0-9_-]{1,40}$/.test(label || '')) throw Error('Set INVITE_LABEL to a non-patient contributor alias.');
 const token = Utilities.getUuid().replace(/-/g,'') + Utilities.getUuid().replace(/-/g,'');
 props.setProperty('INVITE_' + digest_(token), JSON.stringify({label,expires:Date.now()+90*86400000,day:'',count:0}));
 // Only the owner running this function in the editor sees the issued credential.
 console.log('Contributor token (copy privately): ' + token);
}
function registerContributor_(request) {
 if (request.optIn !== true || Object.keys(request).length !== 2) return {ok:false,error:'Confirm contribution enrollment.'};
 const props = PropertiesService.getScriptProperties();
 const lock = LockService.getScriptLock();
 if (!lock.tryLock(5000)) return {ok:false,error:'Enrollment is busy. Try again.'};
 try {
  if (props.getProperty('ENABLED') !== 'true' || props.getProperty('AUTO_ENROLL') !== 'true') {
   return {ok:false,error:'Automatic enrollment is closed. Ask the owner for an access code.'};
  }
  const today = new Date().toISOString().slice(0,10);
  const last = JSON.parse(props.getProperty('REGISTRATIONS') || '{}');
  const count = last.day === today ? last.count : 0;
  if (count >= 10) return {ok:false,error:'Daily enrollment limit reached. Try again tomorrow.'};
  if (count === 0) {
   for (const [key, value] of Object.entries(props.getProperties())) {
    if (key.startsWith('INVITE_') && key !== 'INVITE_LABEL' && JSON.parse(value).expires < Date.now()) props.deleteProperty(key);
   }
  }
  const label = 'contributor-' + Utilities.getUuid().slice(0,18);
  const token = (Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');
  props.setProperties({
   ['INVITE_' + digest_(token)]:JSON.stringify({label,expires:Date.now()+90*86400000,day:'',count:0}),
   REGISTRATIONS:JSON.stringify({day:today,count:count+1})
  });
  return {ok:true,label,token};
 } finally { lock.releaseLock(); }
}
function digest_(text) {
 return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text).map(b=>(b&255).toString(16).padStart(2,'0')).join('');
}
function uploadContribution(request) {
 let lock,created;
 try {
  if (!request || typeof request !== 'object' || request.attested !== true) throw Error('Review and confirm the image before uploading.');
  if (!/^[a-f0-9]{64}$/.test(request.token || '')) throw Error('Invalid or expired contributor token.');
  if (!/^[a-f0-9-]{36}$/.test(request.requestId || '')) throw Error('Invalid request ID.');
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('ENABLED') !== 'true') throw Error('Uploads are not enabled by the owner.');
  const inviteKey = 'INVITE_' + digest_(request.token);
  const invite = JSON.parse(props.getProperty(inviteKey) || 'null');
  if (!invite || invite.expires < Date.now()) throw Error('Invalid or expired contributor token.');
  const image = request.image;
  if (!image || image.mime !== 'image/png' || typeof image.base64 !== 'string' || image.base64.length > Math.ceil(MAX_IMAGE_BYTES/3)*4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.base64)) throw Error('Choose a PNG image under 2 MB.');
  const bytes = Utilities.base64Decode(image.base64);
  const signature = [137,80,78,71,13,10,26,10];
  if (bytes.length > MAX_IMAGE_BYTES || bytes.length < 24 || signature.some((v,i)=>(bytes[i]&255)!==v)) throw Error('Invalid PNG image.');
  const values = {};
  const ranges = {al:[15,40],k1:[25,65],k2:[25,65]};
  for (const eye of ['OD','OS']) {
   values[eye] = {};
   for (const key of ['al','k1','k2']) {
    const value = request.values && request.values[eye] && request.values[eye][key];
    if (value === undefined || value === '') continue;
    if (typeof value !== 'string' || !/^\d{1,2}(?:\.\d{1,2})?$/.test(value) || Number(value)<ranges[key][0] || Number(value)>ranges[key][1]) throw Error('Invalid measurement.');
    values[eye][key] = value;
   }
  }
  const layout = ['Lenstar','IOLMaster','Barrett form','Other'].includes(request.layout) ? request.layout : 'Other';
  lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw Error('Busy. Retry this upload shortly.');
  // Recheck after locking, so revocation and quotas apply to concurrent requests.
  const current = JSON.parse(props.getProperty(inviteKey) || 'null');
  if (props.getProperty('ENABLED') !== 'true' || !current || current.expires < Date.now()) throw Error('Uploads are disabled or the invite expired.');
  const folder = DriveApp.getFolderById(props.getProperty('FOLDER_ID'));
  if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE || folder.getOwner().getEmail() !== EXPECTED_OWNER || folder.getEditors().some(u=>u.getEmail()!==EXPECTED_OWNER) || folder.getViewers().length) throw Error('Owner must restore private folder access.');
  const receipt = digest_(inviteKey + request.requestId).slice(0,32);
  const existing = folder.getFoldersByName(receipt);
  if (existing.hasNext()) return {ok:true,receipt};
  const day = new Date().toISOString().slice(0,10);
  if (current.day !== day) {current.day=day;current.count=0;}
  const daily = JSON.parse(props.getProperty('DAILY') || '{}');
  if (daily.day !== day) {daily.day=day;daily.count=0;}
  const used = Number(props.getProperty('TOTAL_BYTES') || 0);
  if (current.count >= 10 || daily.count >= 50 || used + bytes.length > 200*1024*1024) throw Error('Contribution limit reached. Contact the owner.');
  const capacity=DriveApp.getStorageLimit();
  if(capacity>0 && DriveApp.getStorageUsed()+bytes.length+10240>capacity) throw Error('Owner storage is full.');
  current.count++;daily.count++;
  props.setProperties({[inviteKey]:JSON.stringify(current),DAILY:JSON.stringify(daily)});
  created = folder.createFolder(receipt);
  created.createFile(Utilities.newBlob(bytes,'image/png','measurement.png'));
  // Never store submitted filenames, free text, token, identity fields or arbitrary JSON.
  created.createFile('reference.json',JSON.stringify({schema:1,layout,values,contributor:current.label,receivedAt:new Date().toISOString(),attestation:'synthetic-or-verified-deidentified'},null,2),'application/json');
  props.setProperty('TOTAL_BYTES',String(used+bytes.length));
  return {ok:true,receipt};
 } catch(error) {
  if (created) {try {created.setTrashed(true);} catch {}}
  const allowed=/^(Review and confirm|Invalid|Choose a PNG|Uploads|Busy|Owner|Contribution limit)/;
  return {ok:false,error:allowed.test(error.message)?error.message:'Upload failed. Retry or contact the owner.'};
 } finally {if(lock)lock.releaseLock();}
}

// Visible in the editor function menu, but restricted to the signed-in owner.
function initializeOwner() {
 requireOwner_();
 setupOwner_();
}
function issueOwnerInvite() {
 requireOwner_();
 issueInvite_();
}
function requireOwner_() {
 if (Session.getActiveUser().getEmail() !== EXPECTED_OWNER) throw Error('Owner sign-in required.');
}
