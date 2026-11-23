import {allowedApp,officialURL,validatePayload} from './protocol.js';
import {fillOfficialForm,openUniversalFormula} from './fill.js';
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('import.html')}));
let busy=false;
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 const importer=sender.url===chrome.runtime.getURL('import.html')&&(sender.frameId==null||sender.frameId===0);
 if(message?.action!=='fill'||sender.id!==chrome.runtime.id||(!importer&&(sender.frameId!==0||!allowedApp(sender.url))))return;
 if(busy){reply({ok:false,error:'Another autofill is in progress.'});return;}
 let payload,identity;try{payload=validatePayload(message.payload);if(importer&&message.identity){identity={};for(const [key,limit] of [['name',160],['surgeon',160],['id',80]]){const v=message.identity[key];if(typeof v!=='string'||v.length>limit||/[\x00-\x1f]/.test(v))throw Error('Check the optional identification fields.');identity[key]=v;}}}catch(e){reply({ok:false,error:e.message});return;}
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
   const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:fillOfficialForm,args:[payload,message.calculate===true,identity||{},importer]});
   if(!result?.result?.ok)throw Error('Unable to verify autofill. Review the official tab; do not assume inputs were transferred.');
   if(message.calculate===true){
    let opened=false;
    for(let attempt=0;attempt<60;attempt++){
     await new Promise(resolve=>setTimeout(resolve,500));
     let result;
     try{[result]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:openUniversalFormula});}catch{continue;} // Navigation can temporarily remove the document.
     if(result?.result?.ready){opened=true;break;}
    }
    if(!opened)throw Error('Calculate was requested, but Universal Formula did not become available. Review the official tab for validation messages. Calculation was not retried.');
   }
   reply({ok:true,identityCount:result.result.identityCount,tabId:tab.id});
  }catch(e){reply({ok:false,error:e.message||'Autofill failed. Review the official tab.'});}
  finally{clearTimeout(timer);if(listener)chrome.tabs.onUpdated.removeListener(listener);payload=null;busy=false;}
 })();return true;
});
