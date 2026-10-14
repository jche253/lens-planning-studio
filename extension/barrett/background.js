import {allowedApp,officialURL,validatePayload} from './protocol.js';
import {fillOfficialForm} from './fill.js';
let busy=false;
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(message?.action!=='fill'||sender.id!==chrome.runtime.id||sender.frameId!==0||!allowedApp(sender.url))return;
 if(busy){reply({ok:false,error:'Another autofill is in progress.'});return;}
 let payload;try{payload=validatePayload(message.payload);}catch(e){reply({ok:false,error:e.message});return;}
 busy=true;
 (async()=>{
  let listener,timer;
  try{
   const tab=await chrome.tabs.create({url:officialURL,active:true});
   await new Promise((resolve,reject)=>{
    const check=t=>{if(t.status==='complete'&&t.url===officialURL&&!t.pendingUrl)resolve();};
    listener=(id,info)=>{if(id===tab.id&&info.status==='complete')chrome.tabs.get(tab.id).then(check,reject);};
    chrome.tabs.onUpdated.addListener(listener);
    timer=setTimeout(()=>reject(Error('The official form did not load in time. Finish any website verification yourself, then retry from the app.')),20000);
    chrome.tabs.get(tab.id).then(check,reject);
   });
   const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:fillOfficialForm,args:[payload]});
   if(!result?.result?.ok)throw Error('Unable to verify autofill. Review the official tab; do not assume inputs were transferred.');
   reply({ok:true});
  }catch(e){reply({ok:false,error:e.message||'Autofill failed. Review the official tab.'});}
  finally{clearTimeout(timer);if(listener)chrome.tabs.onUpdated.removeListener(listener);payload=null;busy=false;}
 })();return true;
});
