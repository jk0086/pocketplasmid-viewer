import seqparse from 'seqparse';
import { Buffer } from 'buffer/index.js';
import { XMLParser, XMLValidator } from 'fast-xml-parser';

globalThis.Buffer ??= Buffer;
export const MAX_BYTES = 4 * 1024 * 1024;
export const MAX_BP = 1000000;
const bases = /^[ACGTRYKMSWBDHVN]+$/;
const pairs = Object.fromEntries([... 'ACGTRYKMSWBDHVN'].map((c,i)=>[c,'TGCAYRMKSWVHDBN'[i]]));
export const reverseComplement = s => Array.from(s,c=>pairs[c]).reverse().join('');
export async function sha(bytes) {
  const digest = await crypto.subtle.digest('SHA-256',typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes);
  return Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function sequence(raw) {
  const value=raw.replace(/\s+/g,'').toUpperCase();
  if (value.length>MAX_BP || !bases.test(value)) throw Error('Expected 1 to 1,000,000 DNA bases (IUPAC).');
  return value;
}
const decode = b => {
  try { return new TextDecoder('utf-8',{fatal:true}).decode(b); }
  catch { return new TextDecoder('gb18030').decode(b); }
};
function intervals(start,end,length,circular,strand) {
  if (![start,end].every(n=>Number.isSafeInteger(n) && n>=1 && n<=length)) throw Error('Annotation outside sequence bounds.');
  if (start<=end) return [{start:start-1,end,strand}];
  if (!circular) throw Error('Origin-spanning annotation on a linear record.');
  const pieces=[{start:start-1,end:length,strand},{start:0,end,strand}];
  return strand===-1 ? pieces.reverse() : pieces;
}
function location(expr,length,circular,depth=0) {
  if (depth>12) throw Error('Location nesting is too deep.');
  const leaf=expr.match(/^[<>]?(\d+)(?:\.\.[<>]?(\d+))?$/);
  if (leaf) return intervals(+leaf[1],+(leaf[2]||leaf[1]),length,circular,1);
  const group=expr.match(/^(complement|join|order)\((.+)\)$/);
  if (!group) throw Error('Unsupported GenBank feature location.');
  const children=[]; let level=0, start=0;
  for (let i=0;i<group[2].length;i++) {
    const c=group[2][i];
    if (c==='(') level++;
    if (c===')') level--;
    if (c===',' && level===0) { children.push(group[2].slice(start,i)); start=i+1; }
    if (level<0) throw Error('Invalid feature location.');
  }
  if (level!==0) throw Error('Invalid feature location.');
  children.push(group[2].slice(start));
  const parts=children.flatMap(s=>location(s,length,circular,depth+1));
  return group[1]==='complement' ? parts.reverse().map(p=>({...p,strand:-p.strand})) : parts;
}
function genbank(text) {
  const locus=text.match(/^LOCUS\s+(\S+)\s+(\d+)\s+bp\b(.*)$/im);
  const origin=text.match(/^ORIGIN\b[^\n]*\n([\s\S]*?)^\/\/\s*$/m);
  if (!locus || !origin || (text.match(/^LOCUS\s/gm)||[]).length!==1 || !/\/\/\s*$/.test(text)) throw Error('Expected one complete GenBank DNA record.');
  const seq=sequence(origin[1].replace(/[0-9]/g,''));
  if (seq.length!==Number(locus[2])) throw Error('GenBank length differs from LOCUS.');
  const topology=/\bcircular\b/i.test(locus[3])?'circular':/\blinear\b/i.test(locus[3])?'linear':'unknown';
  const section=text.slice(0,origin.index).match(/^FEATURES[^\n]*\n([\s\S]*?)(?=^\S|(?![\s\S]))/m)?.[1]||'';
  const features=[]; let block;
  for (const line of section.split(/\r?\n/)) {
    const header=line.match(/^ {5}(\S+)\s+(.+)$/);
    if (header) { block={type:header[1],loc:header[2].trim(),q:Object.create(null),values:[]}; features.push(block); continue; }
    if (!block || !line.trim()) continue;
    const value=line.trim(), qualifier=value.match(/^\/([\w-]+)(?:=(.*))?$/);
    const prev=block.values.at(-1);
    if (qualifier && (!prev || !prev.value.startsWith('"') || /"$/u.test(prev.value.slice(1)))) {
      block.values.push({key:qualifier[1],value:qualifier[2]||''});
    } else if (prev) prev.value+=(prev.key==='translation'?'':' ')+value;
    else block.loc+=value;
  }
  let sourceAnnotation=null;
  const normalized=features.map(f=>{
    for (const {key,value} of f.values) (f.q[key]??=[]).push(value.replace(/^"|"$/g,'').replace(/""/g,'"'));
    if (f.type==='source') { sourceAnnotation={location:f.loc,qualifiers:f.q}; return null; }
    const parts=location(f.loc,seq.length,topology==='circular');
    return {type:f.type,label:f.q.label?.[0]||f.q.gene?.[0]||f.q.product?.[0]||f.q.note?.[0]||f.type,qualifiers:f.q,parts,source_location:f.loc};
  }).filter(Boolean);
  return {seq,topology,features:normalized,sourceAnnotation,title:locus[1],description:text.match(/^DEFINITION\s+(.+)$/m)?.[1]?.trim()};
}
function snap(bytes) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  if (bytes.length<19 || bytes[0]!==9 || view.getUint32(1)!==14 || view.getUint16(13)!==1) throw Error('Invalid SnapGene DNA header.');
  let seq,topology; const features=[];
  const parser=new XMLParser({attributeNamePrefix:'',ignoreAttributes:false,parseTagValue:false,isArray:n=>['Q','V','Segment','Feature'].includes(n),processEntities:true});
  for (let off=19;off<bytes.length;) {
    if (bytes.length-off<5) throw Error('Truncated SnapGene packet.');
    const type=bytes[off], size=view.getUint32(off+1); off+=5;
    if (size>bytes.length-off) throw Error('Truncated SnapGene payload.');
    const data=bytes.subarray(off,off+size); off+=size;
    if (type===0) {
      if (seq || size<2) throw Error('Invalid SnapGene sequence packet.');
      topology=data[0]&1?'circular':'linear'; seq=sequence(new TextDecoder().decode(data.subarray(1)));
    }
    if (type===10) {
      const xml=new TextDecoder().decode(data);
      if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml)!==true) throw Error('Invalid SnapGene feature XML.');
      const parsed=parser.parse(xml);
      if (!Object.hasOwn(parsed,'Features')) throw Error('Missing SnapGene feature collection.');
      features.push(...(parsed.Features?.Feature||[]));
    }
  }
  if (!seq) throw Error('Missing SnapGene DNA sequence.');
  return {seq,topology,features:features.map(f=>{
    const strand=Number(f.directionality)===2?-1:Number(f.directionality)===1?1:0;
    const q=Object.create(null);
    for (const item of f.Q||[]) {
      const values=(item.V||[]).map(v=>typeof v==='string'?v:String(v.text??v.predef??v.int??v['#text']??''));
      (q[item.name]??=[]).push(...values);
    }
    const parts=(f.Segment||[]).flatMap(s=>{
      const m=String(s.range).match(/^(\d+)(?:-(\d+))?$/);
      if (!m) throw Error('Unrecognized SnapGene segment range.');
      return intervals(+m[1],+(m[2]||m[1]),seq.length,topology==='circular',strand).map(p=>({...p,color:/^#[a-f0-9]{6}$/i.test(s.color)?s.color:null}));
    });
    return {label:f.name||f.type||'Unnamed feature',type:f.type||'misc_feature',qualifiers:q,parts};
  })};
}
export async function parseRecord(bytes,filename='',paste=false) {
  if (!(bytes instanceof Uint8Array) || bytes.length===0 || bytes.length>MAX_BYTES) throw Error('Choose a file between 1 byte and 4 MiB.');
  // Reject common binary containers before decoding their payload as text.
  if ((bytes[0]===0x50&&bytes[1]===0x4b)||(bytes[0]===0x89&&bytes[1]===0x50)||
      (bytes[0]===0xff&&bytes[1]===0xd8)||new TextDecoder().decode(bytes.subarray(0,5))==='%PDF-')
    throw Error('Unsupported file format.');
  const isSnap=bytes.length>=13 && new TextDecoder().decode(bytes.subarray(5,13))==='SnapGene';
  const text=isSnap?'SnapGene':decode(bytes).replace(/^\uFEFF/,'').trim();
  let data,format,ext;
  if (isSnap) { data=snap(bytes); format='SnapGene DNA'; ext='dna'; }
  else if (/^LOCUS\s/.test(text)) { data=genbank(text); format='GenBank'; ext='gb'; }
  else if (text.startsWith('>')) {
    const [header,...lines]=text.split(/\r?\n/);
    if (lines.some(s=>s.startsWith('>'))) throw Error('Choose a single-record FASTA file.');
    data={seq:sequence(lines.join('')),title:header.slice(1).trim(),topology:'unknown',features:[]}; format='FASTA'; ext='fasta';
  } else if (paste) {data={seq:sequence(text),title:'Pasted sequence',topology:'unknown',features:[]};format='DNA sequence';}
  else throw Error('Choose a SnapGene, GenBank or FASTA file.');
  const declared=filename.split('.').at(-1)?.toLowerCase();
  const expected={dna:'dna',gb:'gb',gbk:'gb',fa:'fasta',fas:'fasta',fasta:'fasta',fna:'fasta'};
  if (filename.includes('.') && expected[declared] && expected[declared]!==ext) throw Error('File content differs from its extension.');
  if (ext) {
    let parsed;
    try { [parsed]=seqparse.parseFile(text,{fileName:'record.'+ext,source:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)}); }
    catch { throw Error('The file could not be decoded by the sequence parser.'); }
    if (parsed.seq.toUpperCase()!==data.seq) throw Error('Sequence integrity check failed.');
  }
  const name=filename||data.title||'Untitled';
  if (data.features.length>3000) throw Error('This viewer supports up to 3,000 annotations.');
  const pieceCount=data.features.reduce((n,f)=>n+f.parts.length,0);
  const annotatedBases=data.features.reduce((n,f)=>n+f.parts.reduce((m,p)=>m+p.end-p.start,0),0);
  if (pieceCount>8000 || annotatedBases>8000000) throw Error('Annotation data exceeds the viewer limit.');
  const features=await Promise.all(data.features.map(async(f,i)=>{
    if (!f.parts?.length) throw Error('Feature has no segments.');
    const segments=f.parts.map((p,j)=>({...p,biological_order_index:j,coordinate_model:'0-based half-open [start,end)'}));
    const strands=new Set(segments.map(p=>p.strand));
    const biological=segments.map(p=>p.strand===-1?reverseComplement(data.seq.slice(p.start,p.end)):data.seq.slice(p.start,p.end)).join('');
    return {id:name+'#'+(i+1),display_name:f.label,source_name:f.label,type:f.type,strand:strands.size===1?segments[0].strand:0,segments,total_length:biological.length,qualifiers:f.qualifiers,notes:f.qualifiers.note||[],translation:f.qualifiers.translation?.[0]||null,source_location:f.source_location,biological_sequence_sha256:await sha(biological),provenance:{name:'SOURCE_ANNOTATION',coordinates:'SOURCE_ANNOTATION',sequence:'EXACT_SEQUENCE_DETECTION'},confidence:'GOLD'};
  }));
  return {contract:'PARSER_CONTRACT_v0.1',source_filename:filename,source_format:format,source_sha256:await sha(bytes),name,description:data.description||null,sequence:data.seq,sequence_length:data.seq.length,sequence_sha256:await sha(data.seq),topology:data.topology,circular:data.topology==='circular',features,source_annotation:data.sourceAnnotation||null,warnings:[],parser_provenance:ext?'seqparse@0.2.2 + singleton patch / PocketPlasmid normalization':'IUPAC text validation'};
}

