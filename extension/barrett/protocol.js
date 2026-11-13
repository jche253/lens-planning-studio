export const officialURL='https://calc.apacrs.org/barrett_universal2105/';
export function allowedApp(url){try{const u=new URL(url);return u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&['5173','5180'].includes(u.port)&&u.pathname==='/';}catch{return false;}}
export function validatePayload(p){
 if(p?.version===2&&p.eye==='OU'){
  if(!Array.isArray(p.eyes)||p.eyes.length!==2||p.eyes.some(e=>e?.version!==1))throw Error('OU requires both eyes');
  const eyes=p.eyes.map(validatePayload);
  if(eyes[0].eye!=='OD'||eyes[1].eye!=='OS')throw Error('OU requires OD then OS');
  if(eyes[0].lens!==eyes[1].lens||Number(eyes[0].constant)!==Number(eyes[1].constant)||eyes[0].index!==eyes[1].index)throw Error('The official form shares one lens constant and K index. Use OD and OS separately for different lenses, constants or indices.');
  return {version:2,eye:'OU',eyes};
 }
 if(!p||p.version!==1||!['OD','OS'].includes(p.eye))throw Error('Invalid autofill request');
 if(typeof p.lens!=='string'||!p.lens.trim()||p.lens.length>100)throw Error('Select an exact lens model');
 if(!['1.3375','1.332'].includes(p.index))throw Error('Supported K indices: 1.3375 or 1.332');
 const output={version:1,eye:p.eye,lens:p.lens,index:p.index};
 const limits={al:[12,38],k1:[30,60],k2:[30,60],acd:[0,6],lt:[2,8],wtw:[8,14],target:[-10,10],constant:[112,125]};
 for(const [key,[min,max]] of Object.entries(limits)){
  const value=p[key];
  if(value===''&&['acd','lt','wtw'].includes(key)){output[key]='';continue;}
  if(typeof value!=='string'||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)||!Number.isFinite(Number(value))||Number(value)<min||Number(value)>max)throw Error(`${key}: enter a value from ${min} to ${max}`);
  output[key]=value;
 }
 if(Number(output.k1)>Number(output.k2))throw Error('K1 exceeds K2; review the measurements');
 return output;
}
