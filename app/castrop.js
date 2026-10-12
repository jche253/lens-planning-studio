// Independent adaptation of Hoffmann & Langenbucher (2024), CC BY 4.0.
// https://doi.org/10.1007/978-3-031-50666-6_38
// Changes: spherical browser implementation, explicit AL-in-ELP interpretation,
// modeled posterior radius, bounds and singularity checks. See docs/CASTROP.md.
export const castropSource='https://link.springer.com/chapter/10.1007/978-3-031-50666-6_38';
export const castropVersion='castrop-2024-research/0.1.0';
export const castropProfile='2024 chapter regression';
function value(x,label,min,max){if(x==null||String(x).trim()===''||!Number.isFinite(Number(x))||Number(x)<min||Number(x)>max)throw Error(`${label}: enter a value from ${min} to ${max}`);return Number(x);}
function div(a,b){if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(b)<1e-10)throw Error('Singular Castrop geometry; no result');const r=a/b;if(!Number.isFinite(r))throw Error('Non-finite Castrop result');return r;}
export function castropModel({al,k1,k2,acd,lt,cct,C,H,R,elpAlBasis,vertex=12}){
 const L=value(al,'AL (mm)',15,40),K1=value(k1,'K1 (D)',25,65),K2=value(k2,'K2 (D)',25,65);
 if(K1>K2)throw Error('K1 exceeds K2');
 const ACD=value(acd,'Castrop requires external ACD (mm)',1,6),LT=value(lt,'Castrop requires lens thickness (mm)',2,7);
 const constants={C:value(C,'Castrop C',0,1),H:value(H,'Castrop H (mm)',-3,3),R:value(R,'Castrop R (D)',-3,3)};
 if(!['Measured AL','Cooke-transformed AL'].includes(elpAlBasis))throw Error('Choose the AL basis used in the Castrop ELP regression');
 const modeledCct=cct==null||String(cct).trim()==='',thickness=modeledCct?500:value(cct,'CCT (µm)',300,800);
 const radius=(337.5/K1+337.5/K2)/2; // mean anterior radii, not radius of mean K
 const length=1.23854+.95855*L-.05467*LT;
 const elp=.045*(elpAlBasis==='Measured AL'?L:length)+.761*ACD-.042*radius+constants.C*LT+constants.H;
 if(elp<=thickness/1000||elp>=length)throw Error('Invalid Castrop predicted lens position');
 const n=1.336,nc=1.376,r=radius/1000,rp=.84*r,t=thickness/1e6,v=value(vertex,'Vertex distance (mm)',0,20)/1000,d=elp/1000;
 const front=(nc-1)/r,back=(n-nc)/rp,cornea=front+back-t/nc*front*back,retinal=div(n,(length-elp)/1000);
 const warnings=[`2024 chapter research profile; ELP uses ${elpAlBasis.toLowerCase()}. Equivalence to the current IOLCon calculator is not established.`,
  `Cooke-transformed AL ${length.toFixed(4)} mm used for vergence; no additional retinal offset. Posterior radius modeled as 0.84 × anterior radius.`,
  `CCT ${thickness} µm (${modeledCct?'modeled, not measured':'entered'}). Corneal equivalent power referenced at the front vertex per the chapter approximation.`];
 return {elp,length,warnings,constants,details:{measuredAL:L,transformedAL:length,elpAlBasis,meanAnteriorRadius:radius,cct:thickness,cctModeled:modeledCct,cornealPower:cornea},
  power:target=>{const q=value(target,'Target refraction (D)',-20,10)-constants.R;const incoming=div(q,1-v*q)+cornea;return retinal-div(incoming,1-d*incoming/n);},
  refraction:power=>{const atLens=retinal-value(power,'IOL power (D)',-100,100);const atCornea=div(atLens,1+d*atLens/n)-cornea;return div(atCornea,1+v*atCornea)+constants.R;}};
}
