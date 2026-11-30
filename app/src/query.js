import {EntityDecoder, ALL_ENTITIES} from '@nodable/entities';
import {reverseComplement} from './parser.js';

const entities = new EntityDecoder({namedEntities: ALL_ENTITIES});
const blockTags = new Set(['br','p','div','li','tr','ul','ol','table','blockquote','hr','pre']);
const inlineTags = new Set(['a','b','i','u','em','strong','span','font','sup','sub','tt','code','img','small','big','td','th','s','strike','html','body']);
export function plain(value) {
  const text = entities.decode(String(value ?? ''));
  return text.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .replace(/<\/?([a-z][\w-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi,(raw,tag)=>{
      tag=tag.toLowerCase();
      return blockTags.has(tag)?'\n':inlineTags.has(tag)?'':raw;
    }).replace(/\r\n?/g,'\n').replace(/[^\S\n]+/g,' ').replace(/ *\n+ */g,'\n').trim();
}
export function featureName(f) {
  const candidates=[f.display_name,...(f.qualifiers.label||[]),...(f.qualifiers.gene||[]),...(f.qualifiers.product||[])].map(plain);
  return candidates.find(n=>n && n.toLowerCase()!==f.type.toLowerCase()) || candidates.find(Boolean) || f.type;
}
export const categories=['Bacterial selection','Mammalian selection','Promoters','Coding sequences','Tags','Replication origins','Sequencing primers','Other elements'];
export function facts(record) {
  const groups=Object.fromEntries(categories.map(k=>[k,[]]));
  for(const f of record.features){
    const name=featureName(f), type=f.type.toLowerCase();
    const evidence=[name,...Object.entries(f.qualifiers).filter(([k])=>!['translation','sequence'].includes(k)).flatMap(([,v])=>v.map(plain))].join(' ');
    const add=k=>groups[k].push({f,text:name});
    const promoter=type==='promoter'||/\bpromoter\b/i.test(name);
    if(promoter){add('Promoters');continue;}
    if(type==='primer_bind'||/\bsequencing primer\b/i.test(evidence)){add('Sequencing primers');continue;}
    if(type==='rep_origin'){add('Replication origins');continue;}
    const coding=type==='cds', gene=coding||type==='gene';
    const tag=/\b(?:tag|[678]xHis|FLAG)\b/i.test(name);
    const resistance=/\bresistan(?:ce|t)\b|\b(?:AmpR|KanR|NeoR|TetR|CmR|HygR|PuroR)\b/i.test(evidence);
    const bacterial=gene && resistance && (/\b(?:bacterial|bacteria|E\.\s*coli)\b/i.test(evidence)||/^(?:ampR|cmR)$/i.test(name));
    const mammalian=gene && resistance && /\b(?:mammalian|mammal|animal cells)\b/i.test(evidence);
    if(coding)add('Coding sequences');
    if(bacterial)add('Bacterial selection');
    if(mammalian)add('Mammalian selection');
    if(tag)add('Tags');
    if(!coding&&!tag&&!bacterial&&!mammalian)add('Other elements');
  }
  return groups;
}
export function featureBases(record,f,biological=true) {
  return f.segments.map(s=>{
    const chunk=record.sequence.slice(s.start,s.end);
    return biological&&s.strand===-1?reverseComplement(chunk):chunk;
  }).join('');
}
export function intervalsFor(start,end,length) {
  return start<end?[[start,end]]:[[start,length],...(end?[[0,end]]:[])];
}
export function sequenceMatches(record,query,limit=200) {
  const q=query.toUpperCase().replace(/\s+/g,'');
  const result={hits:[],count:0,valid:/^[ACGTRYKMSWBDHVN]+$/.test(q)};
  const len=record.sequence_length;
  if(!result.valid||q.length>len)return result;
  const target=record.sequence+(record.circular?record.sequence.slice(0,q.length-1):'');
  const rc=reverseComplement(q),pal=rc===q;
  // KMP counts overlapping hits without repeatedly rescanning long repetitive queries.
  function scan(needle,strand){
    const prefix=new Uint32Array(needle.length);
    for(let i=1,j=0;i<needle.length;i++){
      while(j&&needle[i]!==needle[j])j=prefix[j-1];
      if(needle[i]===needle[j])j++;
      prefix[i]=j;
    }
    const hits=[];
    for(let i=0,j=0;i<target.length;i++){
      while(j&&target[i]!==needle[j])j=prefix[j-1];
      if(target[i]===needle[j])j++;
      if(j===needle.length){
        const start=i+1-j;
        if(start>=len)break;
        result.count++;
        if(hits.length<limit)hits.push({start,end:i%len+1,length:j,strand});
        j=prefix[j-1];
      }
    }
    return hits;
  }
  const forward=scan(q,pal?0:1),reverse=pal?[]:scan(rc,-1);
  result.hits=forward.concat(reverse).sort((a,b)=>a.start-b.start||b.strand-a.strand).slice(0,limit);
  return result;
}
export const searchSequence=(r,q)=>sequenceMatches(r,q).hits;
export async function copyText(value){
  try {await navigator.clipboard.writeText(value);return true;}catch{
    const field=document.createElement('textarea');field.value=value;
    field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
    try{return document.execCommand('copy');}finally{field.remove();}
  }
}
