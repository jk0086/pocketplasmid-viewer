import React,{useMemo} from 'react';
import {featureName,sequenceMatches} from './query.js';
import {useT} from './i18n.js';
export function Search({record,query,setQuery,mode,setMode,focusFeature,focusHit}){
  const t=useT(),q=query.trim();
  const result=useMemo(()=>mode==='Feature'?{hits:[],count:0}:sequenceMatches(record,q),[record,q,mode]);
  const names=useMemo(()=>mode==='DNA'||!q?[]:record.features.filter(f=>featureName(f).toLowerCase().includes(q.toLowerCase())),[record,q,mode]);
  return <><h2>{t('Search')}</h2><div className="searchModes">{['All','Feature','DNA'].map(k=><button key={k} aria-pressed={mode===k} onClick={()=>setMode(k)}>{t(k)}</button>)}</div>
    <label htmlFor="search">{t('Feature name or DNA sequence')}</label><input type="search" id="search" value={query} onChange={e=>setQuery(e.target.value)}/>
    {mode!=='Feature'&&<small>{t('Literal IUPAC matching on both strands.')}</small>}
    {q&&<>{mode!=='DNA'&&<><h3>{t('Feature names')} · {names.length}</h3>{names.map(f=><div className="searchRow" key={f.id}><button className="resultName" onClick={()=>focusFeature(f)}>{featureName(f)}</button><small>{f.segments.map(s=>(s.start+1)+'–'+s.end).join(', ')} · {f.total_length} bp</small><button onClick={()=>focusFeature(f,'Map')}>{t('Map')}</button></div>)}{!names.length&&<p>{t('No matches.')}</p>}</>}
    {mode!=='Feature'&&<><h3>{t('Sequence matches')} · {result.count}</h3>{!result.valid?<p>{t('Enter IUPAC DNA letters.')}</p>:!result.count&&<p>{t('No matches on either strand.')}</p>}{result.count>200&&<small>{t('Showing first 200')}</small>}
    {result.hits.map(h=><div className="searchRow" key={h.start+':'+h.strand}><button className="resultName" onClick={()=>focusHit(h,'Sequence')}>{h.start+1}–{h.end} bp · {t(h.strand===0?'Both strands':h.strand===1?'Forward':'Reverse complement')}</button><small>{q.replace(/\s+/g,'').toUpperCase().slice(0,18)} · {h.length} bp</small><button onClick={()=>focusHit(h,'Map')}>{t('Map')}</button></div>)}</>}</>}</>;
}
