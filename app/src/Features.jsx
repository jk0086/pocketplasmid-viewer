import React,{useMemo,useState} from 'react';
import {featureName,plain,featureBases,copyText} from './query.js';
import {useT} from './i18n.js';
export const direction=f=>f.strand===-1?'Reverse strand':f.strand===1?'Forward strand':'Unspecified / mixed';
const coords=s=>(s.start+1).toLocaleString()+'–'+s.end.toLocaleString()+' bp';
export function Detail({record,f,onSequence,onMap,notify}){
  const t=useT();
  const bio=useMemo(()=>featureBases(record,f),[record,f]),genomic=useMemo(()=>featureBases(record,f,false),[record,f]);
  return <article className="detail"><small>{f.type} · {t('Source annotation')}</small><h3>{featureName(f)}</h3>
    <p>{t(direction(f))} · {f.total_length.toLocaleString()} bp</p>
    <ol>{f.segments.map((s,i)=><li key={i}><button onClick={()=>onSequence(f,s.start)}>{coords(s)} ↗</button></li>)}</ol>
    <div className="actions wrap"><button onClick={()=>onMap(f)}>{t('Show on map')}</button><button onClick={()=>onSequence(f,f.segments[0].start)}>{t('View sequence')}</button></div>
    <details><summary>{t('Qualifiers')}</summary><dl>{Object.entries(f.qualifiers).map(([k,v])=><React.Fragment key={k}><dt>{plain(k)}</dt><dd>{v.map(plain).join('\n')}</dd></React.Fragment>)}{!Object.keys(f.qualifiers).length&&<dd>{t('Unannotated')}</dd>}</dl></details>
    <details><summary>{t('Feature sequence (biological order)')}</summary><code className="preview">{bio}</code><strong>{t('Genomic intervals (+)')}</strong><code className="preview">{genomic}</code></details>
    <button onClick={async()=>notify(t(await copyText(bio)?'Sequence copied.':'Copy unavailable.'))}>{t('Copy feature sequence')}</button></article>;
}
export function Features({record,selected,onFeature,detail}){
  const t=useT(),[sort,setSort]=useState('Position'),[q,setQ]=useState('');
  const items=useMemo(()=>record.features.filter(f=>featureName(f).toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())).sort((a,b)=>
    (sort==='Category'?a.type.localeCompare(b.type):sort==='Name'?featureName(a).localeCompare(featureName(b)):0)||Math.min(...a.segments.map(s=>s.start))-Math.min(...b.segments.map(s=>s.start))),[record,sort,q]);
  return <><h2>{t('Features')} <small>{record.features.length}</small></h2>{selected&&detail}
    <div className="filters"><label>{t('Filter features')}<input type="search" value={q} onChange={e=>setQ(e.target.value)}/></label>
    <label>{t('Order')}<select value={sort} onChange={e=>setSort(e.target.value)}>{['Position','Category','Name'].map(k=><option key={k} value={k}>{t(k)}</option>)}</select></label></div>
    {!items.length&&<p>{t(record.features.length?'No matches.':'No source annotations.')}</p>}
    {items.map((f,i)=><React.Fragment key={f.id}>{sort==='Category'&&(i===0||items[i-1].type!==f.type)&&<h3 className="typeGroup">{f.type}</h3>}
    <button className={'row featureRow '+(selected?.id===f.id?'active':'')} onClick={()=>onFeature(f)}><strong>{featureName(f)}</strong><small>{f.type} · {f.total_length.toLocaleString()} bp · {f.strand===-1?'←':f.strand===1?'→':'·'} {f.segments.length===1?coords(f.segments[0]):f.segments.length+' '+t('segments')}</small></button></React.Fragment>)}</>;
}
