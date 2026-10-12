import {providers} from './formula-providers.js';
import {castropModel,castropSource,castropVersion,castropProfile} from './castrop.js';
// Published thin-lens equations; research implementation, not clinically validated.
// NIDEK US-4000 operator manual pp.158,161–162. See docs/FORMULAS.md.
export const formulaNames=['Barrett Universal II','Castrop','SRK/T','Holladay 1',...Object.keys(providers).filter(n=>n!=='Barrett Universal II')];
export const formulaVersion='published-vergence/0.2.0';
export const barrettURL='https://calc.apacrs.org/barrett_universal2105/';
export const equationSource='https://www.vho.be/media/f5/32/d4/1720024519/66857dc4cb013-Handleiding_US-4000_-_ENG.pdf.pdf';
function number(value,label,min,max){if(value===''||value==null||!Number.isFinite(Number(value))||Number(value)<min||Number(value)>max)throw Error(`${label}: enter a value from ${min} to ${max}`);return Number(value);}
function divide(a,b){if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(b)<1e-9)throw Error('Singular optical geometry; no result');const v=a/b;if(!Number.isFinite(v))throw Error('Non-finite optical result');return v;}
export function opticalModel({formula,al,k1,k2,constant,index=1.3375,vertex=12}){
 const L=number(al,'AL (mm)',15,40),K1=number(k1,'K1 (D)',25,65),K2=number(k2,'K2 (D)',25,65);if(K1>K2)throw Error('K1 exceeds K2');
 if(Number(index)!==1.3375)throw Error('This implementation requires standard K with index 1.3375');
 const K=(K1+K2)/2,R=337.5/K,n=1.336,V=number(vertex,'Vertex distance (mm)',0,20),warnings=[];let length,elp,nc;
 if(formula==='SRK/T'){
  const A=number(constant,'SRK/T A-constant',100,130),Lc=L>24.2?-3.446+1.716*L-.0237*L*L:L;
  const width=-5.41+.58412*Lc+.098*K,radicand=R*R-width*width/4;
  if(radicand<0)warnings.push('SRK/T corneal-height radicand is negative; published H = R branch used.');
  elp=R-Math.sqrt(Math.max(0,radicand))+.62467*A-68.747-3.336;
  length=L+.65696-.02029*L;nc=.333;
 }else if(formula==='Holladay 1'){
  const sf=number(constant,'Holladay 1 surgeon factor',-2,5),Rag=Math.max(R,7),AG=Math.min(13.5,12.5*L/23.45);
  elp=.56+Rag-Math.sqrt(Rag*Rag-AG*AG/4)+sf;length=L+.2;nc=1/3;
 }else throw Error('No local Barrett implementation is available');
 if(elp<=0||elp>=length)throw Error('Invalid predicted lens position; no result');
 if(L<22||L>26)warnings.push('Short/long eye: independent comparison required; no Wang–Koch or other optional AL adjustment applied.');
 const a=n*R-nc*length,b=V*a+length*R,c=n*R-nc*elp,e=V*c+elp*R,g=length-elp;
 return {elp,length,warnings,power:target=>{const t=number(target,'Target refraction (D)',-20,10);return divide(1000*n*(a-.001*t*b),g*(c-.001*t*e));},refraction:power=>{const p=number(power,'IOL power (D)',-100,100);return divide(1000*n*a-p*g*c,n*b-.001*p*g*e);}};
}
export function evaluateScenario(request,scenario){
 const base={scenarioId:scenario.id,eye:scenario.eye,lens:scenario.lens,formula:request.formula,version:formulaVersion,status:'blocked'};
 try{
  if(request.formula==='Barrett Universal II')throw Error('Barrett integration unavailable. Use the official calculator; no fallback formula is substituted.');
  if(providers[request.formula])throw Error(`${request.formula}: external calculator only. No numerical integration or fallback is active. ${providers[request.formula].note}`);
  const eye=request.eyes[scenario.eye];
  if(scenario.placement!=='In the capsular bag')throw Error('Local formulas currently support in-the-bag scenarios only');
  if(Number(scenario.adjustment)!==0)throw Error('Clear the manual power adjustment for an unadjusted formula calculation');
  if(eye.type!=='Standard keratometry')throw Error('Standard keratometry is required; TK is not substituted');
  if((request.sourceObservations||[]).some(o=>o.eye===scenario.eye&&/pseudophakic|aphakic/i.test(o.value)))throw Error('Source identifies a pseudophakic/aphakic eye; this primary implantation workflow is unsupported');
  const isCastrop=request.formula==='Castrop';
  if(isCastrop){
   if(/^MTA[345]U0$/.test(scenario.lens))throw Error('ACIOLs are unsupported by this Castrop in-the-bag profile, regardless of placement selection');
   if(eye.acdDefinition!=='Epithelium to anterior lens')throw Error('Castrop requires ACD defined as epithelium to anterior lens; set Measurement definitions');
   if(eye.castropAlType!=='Traditional optical AL')throw Error('Castrop requires uncorrected traditional optical AL; select its measurement basis');
   if(Number(eye.index)!==1.3375)throw Error('Castrop profile requires standard K with index 1.3375');
   if(scenario.castropProfile!==castropProfile)throw Error('Select a matching 2024 chapter constant profile and enter Castrop C/H/R; A-constants are not converted');
  }
  const constant=request.formula==='Holladay 1'?scenario.surgeonFactor:scenario.constant;
  const model=isCastrop?castropModel({al:eye.fields.al.value,k1:eye.fields.k1.value,k2:eye.fields.k2.value,acd:eye.fields.acd.value,lt:eye.fields.lt.value,cct:eye.castropCct,C:scenario.castropC,H:scenario.castropH,R:scenario.castropR,elpAlBasis:eye.castropElpAlBasis}):opticalModel({formula:request.formula,al:eye.fields.al.value,k1:eye.fields.k1.value,k2:eye.fields.k2.value,index:eye.index,constant});
  const continuous=model.power(scenario.target);if(continuous<0||continuous>40)throw Error('Target power is outside this prototype’s 0–40 D calculation range');
  const center=Math.round(continuous*2)/2;
  const candidates=Array.from({length:7},(_,i)=>center+(i-3)*.5).filter(p=>p>=0&&p<=40).map(power=>({power,refraction:model.refraction(power)}));
  return {...base,status:'research',version:isCastrop?castropVersion:formulaVersion,constant:isCastrop?`${model.constants.C} / ${model.constants.H} / ${model.constants.R}`:Number(constant),constantType:isCastrop?'Castrop C / H (mm) / R (D)':request.formula==='Holladay 1'?'Surgeon factor':'A-constant',...(isCastrop?{constants:model.constants,details:model.details,constantProfile:scenario.castropProfile}:{}),continuous,elp:model.elp,candidates,warnings:[...model.warnings,'Unvalidated research calculation. Candidate grid is illustrative, not verified lens inventory.'],vertex:12,source:isCastrop?castropSource:equationSource};
 }catch(error){return {...base,reason:error.message};}
}
export function handoffText(c){return [`${c.formula||'Barrett Universal II'} — manual entry summary (no identifiers)`, 'Verify the provider’s required fields, constant type and model. Missing values are not zero. ACD is in mm; confirm epithelium-to-lens definition. AL/ACD/LT/WTW in mm; K in D; targets in D.',...c.scenarios.filter(s=>c.eyes[s.eye]?.enabled).map(s=>{const e=c.eyes[s.eye];return `${s.eye}: ${s.lens}; ${s.placement}; target ${s.target} D; A-constant ${s.constant||'not entered'}; K type ${e.type}; K index ${e.index}; ACD definition ${e.acdDefinition}; ${['al','k1','k2','acd','lt','wtw'].map(k=>`${k.toUpperCase()} ${e.fields[k].value||'not provided'}`).join('; ')}`;})].join('\n');}
