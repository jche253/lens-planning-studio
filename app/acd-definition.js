// Infer only explicit endpoints on an ACD definition line, never from layout or value.
export function detectAcdDefinition(text){
 const evidence=String(text||'').split(/[\r\n]+/).filter(line=>/\bACD\b|anterior chamber depth/i.test(line)&&!/\bnot\b|unknown|uncertain|\?/i.test(line));
 const hits=[];
 for(const line of evidence){
  if(!/anterior\s+lens(?:\s+surface)?/i.test(line))continue;
  if(/(?:corneal\s+)?epithelium\s*(?:to|[-\u2013\u2014])\s*(?:the\s+)?anterior\s+lens/i.test(line))hits.push({value:'Epithelium to anterior lens',evidence:line});
  if(/(?:corneal\s+)?endothelium\s*(?:to|[-\u2013\u2014])\s*(?:the\s+)?anterior\s+lens/i.test(line))hits.push({value:'Endothelium to anterior lens',evidence:line});
 }
 return new Set(hits.map(h=>h.value)).size===1?hits[0]:null;
}
export function annotateAcdDefinitions(items,read){
 return items.map(item=>{
  if(item.key!=='acd')return item;
  let text=read.columns?.find(column=>column.eye===item.eye)?.text;
  if(text==null){
   let eye=null;const lines=[];
   for(const line of String(read.text||'').split(/[\r\n]+/)){
    const labels=[...line.matchAll(/\b(OD|OS)\b/gi)].map(m=>m[1].toUpperCase());
    if(labels.length)eye=new Set(labels).size===1?labels[0]:null;
    if(eye===item.eye)lines.push(line);
   }
   text=lines.join('\n');
  }
  const definition=detectAcdDefinition(text);
  return {...item,source:{...item.source,acdDefinition:definition}};
 });
}
