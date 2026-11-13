// This bridge only accepts a live click from the local application, never a remote website.
if(['5173','5180'].includes(location.port)&&location.pathname==='/'){
 let busy=false;
 window.addEventListener('message',async event=>{
  if(event.source!==window||event.origin!==location.origin||event.data?.channel!=='lens-barrett-request')return;
  const {id,action,payload,calculate}=event.data;
  if(typeof id!=='string'||id.length>80)return;
  const reply=result=>window.postMessage({channel:'lens-barrett-response',id,...result},location.origin);
  if(action==='ping'){reply({ok:true,protocolVersion:3});return;}
  if(action!=='fill')return;
  if(!navigator.userActivation.isActive){reply({ok:false,error:'Click Autofill again to authorize this transfer.'});return;}
  if(busy){reply({ok:false,error:'An autofill request is already running.'});return;}
  busy=true;
  try{reply(await chrome.runtime.sendMessage({action:'fill',payload,calculate:calculate===true}));}
  catch{reply({ok:false,error:'Extension disconnected. Reload the local app and try again.'});}
  finally{busy=false;}
 });
}
