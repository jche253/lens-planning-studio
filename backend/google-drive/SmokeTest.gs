// Optional owner-run live storage test. Never put a token in source control.
// Set TEMP_TEST_TOKEN to a dedicated temporary invite in Script Properties.
// This test revokes that invite and removes TEMP_TEST_TOKEN even on failure.
function smokeTestOwner() {
 requireOwner_();
 const props = PropertiesService.getScriptProperties();
 const token = props.getProperty('TEMP_TEST_TOKEN');
 if (!token || !/^[a-f0-9]{64}$/.test(token)) throw Error('Set TEMP_TEST_TOKEN to a dedicated test invite.');
 try {
  // Synthetic 1x1 PNG; no screenshot or patient data is read.
  const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8ZkAAAAASUVORK5CYII=';
  const request = {token,attested:true,requestId:Utilities.getUuid(),image:{mime:'image/png',base64},layout:'Other',values:{OD:{al:'24.12',k1:'43.25',k2:'44.00'},OS:{al:'24.05',k1:'43.00',k2:'43.75'}}};
  const rejected = uploadContribution({...request,token:'0'.repeat(64)});
  if (rejected.ok || !/Invalid/.test(rejected.error)) throw Error('Invalid-token rejection failed.');
  const saved = uploadContribution(request);
  if (!saved.ok) throw Error(saved.error);
  const duplicate = uploadContribution(request);
  if (!duplicate.ok || duplicate.receipt !== saved.receipt) throw Error('Duplicate prevention failed.');
  const root = DriveApp.getFolderById(props.getProperty('FOLDER_ID'));
  const folders = root.getFoldersByName(saved.receipt);
  const folder = folders.next();
  if (folders.hasNext()) throw Error('Duplicate receipt folder.');
  const image = folder.getFilesByName('measurement.png').next();
  const reference = folder.getFilesByName('reference.json').next();
  const data = JSON.parse(reference.getBlob().getDataAsString());
  if (Utilities.base64Encode(image.getBlob().getBytes()) !== base64) throw Error('Image readback mismatch.');
  if (JSON.stringify(data.values) !== JSON.stringify(request.values)) throw Error('Measurement readback mismatch.');
  console.log('PASS: invalid-token rejection, synthetic upload, duplicate prevention and image/measurement readback. Receipt: ' + saved.receipt);
 } finally {
  props.deleteProperty('INVITE_' + digest_(token));
  props.deleteProperty('TEMP_TEST_TOKEN');
  console.log('Temporary test invite revoked and temporary token property removed.');
 }
}
