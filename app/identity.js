// Label-based extraction only. Never guess a surname from an unordered full name.
export function extractIdentity(text, source = {}) {
  const identity = {}, provenance = {}, warnings = [];
  const labels = /\b((?:patient|pt\.?)\s+(?:last\s*name|surname|family\s*name|name(?:\s*\(last\s*,\s*first\))?|[i1]d|number|no\.?)|last\s*name|surname|family\s*name|doctor\s*name|surgeon(?:\s*name)?|physician(?:\s*name)?|doctor|exam(?:ination)?\s*date|date\s*of\s*birth|DOB|date|operator|gender|sex|age|(?:patient|pt\.?)(?=\s|[:=])|(?:ID|MRN)(?=\s*[:=#]|\s+\d))\s*[:=#]?\s*/gi;
  const header=text.split(/\r?\n/).slice(0,4).find(line=>/^[\p{L} '\-]+,\s*[\p{L} '\-]+,\s*\d{1,2}\/\d{1,2}\/\d{4}/u.test(line));
  if(header)text='Patient: '+header.split(',').slice(0,2).join(',')+'\n'+text;
  const matches = [...text.matchAll(labels)];
  const candidates = {};
  for (let i=0;i<matches.length;i++) {
    const match=matches[i], label=match[1].toLowerCase();
    if(label==='id'&&/\b(?:lens|device|model|implant|formula)\s*$/i.test(text.slice(Math.max(0,match.index-30),match.index)))continue;
    const remainder=text.slice(match.index+match[0].length,matches[i+1]?.index??text.length);
    const raw=remainder.split(/[\r\n|;\t]/)[0].trim();
    if (!raw || raw.length>160) continue;
    let key, value=raw;
    if (/surgeon|doctor|physician/.test(label)) key='surgeon';
    else if (/^(?:id|mrn)$|\s(?:[i1]d|number|no\.?)$/.test(label)) key='id';
    else if (/exam.*date/.test(label)) {key='date';if(!/^\d{4}-\d{2}-\d{2}$/.test(value))continue;}
    else if (/last\s*name|surname|family\s*name|patient|^pt/.test(label)) {
      key='name';
      if (!/last\s*name|surname|family\s*name/.test(label)) {
        if (value.includes(',')) value=value.split(',')[0].trim();
        else if (/\s/.test(value)) {warnings.push('Patient full name found, but surname order is unclear. Enter the last name manually.');continue;}
      }
    } else continue;
    if (key==='id'&&!/^[\p{L}\p{N}][\p{L}\p{N}._/ -]{0,79}$/u.test(value)) continue;
    if (['name','surgeon'].includes(key)&&(!/\p{L}/u.test(value)||/[\d<>:=]/.test(value))) continue;
    (candidates[key]??=[]).push({value,raw,label:match[1],source});
  }
  for(const [key,values] of Object.entries(candidates)) {
    const unique=[...new Set(values.map(v=>v.value.toLocaleLowerCase()))];
    if(unique.length!==1){warnings.push(`Conflicting ${key==='name'?'patient last name':key} values in source; enter manually.`);continue;}
    identity[key]=values[0].value;
    provenance[key]={method:'extracted',original:values[0].raw,label:values[0].label,source};
  }
  return {identity,provenance,warnings};
}
