import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRecord,reverseComplement} from '../src/parser.js';
import {toRenderedSvg} from '../src/map.js';
import {searchSequence,facts} from '../src/query.js';
import {dna,gb,fasta,bases} from './fixtures.mjs';
const enc=s=>new TextEncoder().encode(s);
test('SnapGene binary singleton, reverse multipart, XML text and stable segment IDs',async()=>{
  const r=await parseRecord(dna(),'中文 & "example".DNA');
  assert.equal(r.sequence,bases);assert.equal(r.features[0].display_name,'环段 & example');
  assert.equal(r.topology,'circular');assert.deepEqual(r.features[0].segments.map(s=>[s.start,s.end,s.strand]),[[60,64,-1],[0,3,-1]]);
  const {svg,mapping}=toRenderedSvg(r);
  assert.equal(mapping.length,2);assert.equal(mapping[1].canonicalFeatureId,r.features[0].id);
  assert.match(svg,/data-render-id="F001::seg1"/);assert.ok(!svg.includes('id="中文 & "'));
});
test('GenBank ordered complement, one-base coordinate and qualifiers',async()=>{
 const r=await parseRecord(gb,'sample.GBK');
 assert.equal(r.sequence,bases);assert.equal(r.features[0].qualifiers.label[0],'Reverse example');
 assert.deepEqual(r.features[0].segments.map(s=>[s.start,s.end]),[[0,3],[59,64]]);
 assert.deepEqual(r.features[1].segments.map(s=>[s.start,s.end]),[[11,12]]);
});
test('FASTA, IUPAC paste, circular search and naked sequences with unknown topology',async()=>{
 const r=await parseRecord(fasta,'');assert.equal(r.source_format,'FASTA');assert.equal(r.topology,'unknown');
 assert.equal((await parseRecord(enc(' aCgTryN '),'',true)).sequence,'ACGTRYN');
 assert.equal(reverseComplement('ARCGN'),'NCGYT');
 const circ=await parseRecord(dna(),'test.dna');
 assert.ok(searchSequence(circ,'TAC').some(h=>h.start===63 && h.end===2));
 assert.ok(searchSequence(r,'TAC').some(h=>h.strand===-1));
 assert.deepEqual(facts(r)['Bacterial selection'],[]);assert.match(toRenderedSvg(r).svg,/viewBox=/);
});
test('rejects fake, truncated, contradictory and multi-record inputs',async()=>{
 for(const [b,f] of [[enc('transport only'),'fake.dna'],[dna().slice(0,-1),'bad.dna'],[gb,'bad.dna'],[enc('>x\nACG\n>y\nTTT'),'x.fa'],[enc('>x\nAX'),'x.fa'],[enc('LOCUS X 9 bp\nORIGIN\n1 act\n//'),'x.gb']])await assert.rejects(parseRecord(b,f));
});
test('unknown MIME/name and linear case-insensitive extension',async()=>{
 assert.equal((await parseRecord(dna(),'')).sequence,bases);
 const buf=dna();buf[24]=0;
 const r=await parseRecord(buf,'upper.DNA');assert.equal(r.topology,'linear');
 assert.match(toRenderedSvg(r).svg,/polygon/);
});
