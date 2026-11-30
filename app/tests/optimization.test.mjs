import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRecord,reverseComplement,sha} from '../src/parser.js';
import {plain,featureName,facts,featureBases,sequenceMatches,intervalsFor} from '../src/query.js';
import {toRenderedSvg} from '../src/map.js';
import {gb,dna} from './fixtures.mjs';

test('formatted source remains intact; named entities, numeric entities, newlines and names display as text',()=>{
  const v='<p><b>甲 &amp; β</b></p><p>2 &lt; 4 &copy; &#x3b1;</p></html>';
  assert.equal(plain(v),'甲 & β\n2 < 4 © α');
  assert.equal(plain('<i title="a>b">one</i><br/>two'),'one\ntwo');
  assert.equal(plain('<script>ignored()</script>safe'),'safe');
  assert.equal(featureName({display_name:'CDS',type:'CDS',qualifiers:{gene:['Actual name']}}),'Actual name');
});
test('selection evidence is host-specific; regulatory and primer annotations never imply drug selection',()=>{
  const f=(name,type,note='')=>({display_name:name,type,qualifiers:{note:[note]}});
  const fs=[f('AmpR promoter','promoter'),f('AmpR','CDS'),f('NeoR','CDS'),f('M13 rev','primer_bind'),f('Marker','CDS','mammalian selection; confers resistance'),f('His-tag','misc_feature'),f('ori','rep_origin')];
  const g=facts({features:fs});const names=k=>g[k].map(x=>x.text);
  assert.deepEqual(names('Bacterial selection'),['AmpR']);assert.deepEqual(names('Mammalian selection'),['Marker']);
  assert.deepEqual(names('Promoters'),['AmpR promoter']);assert.deepEqual(names('Sequencing primers'),['M13 rev']);
  assert.ok(names('Coding sequences').includes('NeoR'));assert.equal(fs[4].qualifiers.note[0],'mammalian selection; confers resistance');
});
test('biological feature copy agrees with the contract; forward genomic intervals stay separate',async()=>{
 for(const [bytes,name] of [[gb,'a.gb'],[dna(),'b.dna']]){
  const r=await parseRecord(bytes,name),f=r.features[0];
  assert.equal(await sha(featureBases(r,f)),f.biological_sequence_sha256);
  assert.equal(featureBases(r,f,false),f.segments.map(s=>r.sequence.slice(s.start,s.end)).join(''));
 }
});
test('literal IUPAC, cross-origin, reverse, palindrome, empty and capped result counts',()=>{
 const r={sequence:'ACGTTGCA',sequence_length:8,circular:true};
 assert.ok(sequenceMatches(r,'caac').hits.some(h=>h.start===6&&h.end===2));
 assert.ok(sequenceMatches(r,'gca').hits.some(h=>h.strand===-1));
 const pal=sequenceMatches(r,'acgt');assert.equal(pal.hits.length,1);assert.equal(pal.hits[0].strand,0);
 for(const q of ['','bad!','TTTTTTTTTT'])assert.equal(sequenceMatches(r,q).count,0);
 assert.equal(sequenceMatches({...r,sequence:'NNNN',sequence_length:4},'A').count,0);
 const many=sequenceMatches({sequence:'A'.repeat(1000000),sequence_length:1000000,circular:false},'AA');assert.equal(many.count,999999);assert.equal(many.hits.length,200);
 assert.deepEqual(intervalsFor(7,2,8),[[7,8],[0,2]]);assert.deepEqual(intervalsFor(7,8,8),[[7,8]]);
});
test('dense map preserves canonical identity, direction, color and safe names',async()=>{
 const r=await parseRecord(dna(),'map.dna');r.features=Array.from({length:64},(_,i)=>({...r.features[0],id:'f'+i,display_name:'<b>Marker</b> '+i,segments:[{start:i,end:i+1,strand:i%2?-1:1,color:'#39aa78'}]}));
 const {svg,mapping}=toRenderedSvg(r);assert.equal(mapping.length,64);assert.equal((svg.match(/data-render-id=/g)||[]).length,64);
 assert.ok(svg.includes('hitArea'));assert.ok(svg.includes('Marker 0'));assert.ok(!svg.includes('<b>'));
});
