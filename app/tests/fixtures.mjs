// Short, non-coding test data authored for this viewer.
export const bases='ACGT'.repeat(16);
const encode=t=>new TextEncoder().encode(t);
function packet(type,bytes) {
  const buf=new Uint8Array(5+bytes.length);
  buf[0]=type; new DataView(buf.buffer).setUint32(1,bytes.length);
  buf.set(bytes,5); return buf;
}
export function dna() {
  const header=new Uint8Array([...encode('SnapGene'),0,1,0,1,0,1]);
  const xml='<Features><Feature name="环段 &amp; example" type="misc_feature" directionality="2"><Segment range="61-64" color="#43978a"/><Segment range="1-3" color="#43978a"/><Q name="note"><V text="Example annotation"/></Q></Feature></Features>';
  return Uint8Array.from([...packet(9,header),...packet(0,[1,...encode(bases)]),...packet(10,encode(xml))]);
}
export const gb=encode(['LOCUS       Example 64 bp DNA circular SYN 01-JAN-2020','DEFINITION  Viewer fixture.','FEATURES             Location/Qualifiers','     misc_feature    complement(join(60..64,1..3))','                     /label="Reverse example"','     misc_feature    12','                     /label="Point"','ORIGIN','        1 '+bases.toLowerCase(),'//',''].join('\n'));
export const fasta=encode('>Example linear display\n'+bases+'\n');

