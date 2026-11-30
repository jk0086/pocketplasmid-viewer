import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {parseRecord,MAX_BYTES} from './parser.js';
import {facts,featureName,intervalsFor,plain} from './query.js';
import {recentFiles,remember} from './recent.js';
import {MapView} from './Map.jsx';
import {Sequence} from './Sequence.jsx';
import {Features,Detail} from './Features.jsx';
import {Search} from './Search.jsx';
import {Language,languagePreference,resolveLanguage,translator} from './i18n.js';
import {ReleaseInfo} from './ReleaseInfo.jsx';
import brand from '../brand.json';
import './style.css';
const Documents=registerPlugin('Documents'),tabs=['Overview','Map','Features','Sequence','Search'];
const empty=[];
if(Capacitor.isNativePlatform())document.documentElement.classList.add('native');
function App(){
  const [r,setR]=useState(null),[tab,setTab]=useState('Map'),[sel,setSel]=useState(null),[selection,setSelection]=useState(null);
  const [query,setQuery]=useState(''),[mode,setMode]=useState('All'),[recent,setRecent]=useState([]),[paste,setPaste]=useState(false),[raw,setRaw]=useState('');
  const [error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[settings,setSettings]=useState(false);
  const [pref,setPref]=useState(languagePreference),[system,setSystem]=useState(navigator.language);
  const lang=pref==='auto'?(/^zh/i.test(system)?'zh':'en'):resolveLanguage(pref),t=useMemo(()=>translator(lang),[lang]);
  const file=useRef(),epoch=useRef(0),native=useRef({id:0,ticket:0});
  const selected=r?.features.find(f=>f.id===sel),groups=useMemo(()=>r?facts(r):{},[r]);
  useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-CN':'en';},[lang]);
  useEffect(()=>{const change=()=>setSystem(navigator.language);window.addEventListener('languagechange',change);return ()=>window.removeEventListener('languagechange',change);},[]);
  useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),3200);return ()=>clearTimeout(timer);},[message]);
  useEffect(()=>{if(!r)return;const frame=requestAnimationFrame(()=>requestAnimationFrame(()=>{if(performance.getEntriesByName('document-start').length){performance.clearMeasures('document-to-map');performance.measure('document-to-map','document-start');}}));return ()=>cancelAnimationFrame(frame);},[r]);
  function clear(){setR(null);setSel(null);setSelection(null);setQuery('');setMode('All');setError('');setMessage('');}
  function begin(){const n=++epoch.current;performance.clearMarks('document-start');performance.mark('document-start');clear();setBusy(true);setPaste(false);return n;}
  function fail(e,id){if(epoch.current===id){setBusy(false);setError(e.message||'Unable to open file.');}}
  async function receive(bytes,name,pasted=false,id=begin()){
    try {
      const record=await parseRecord(bytes,name,pasted);
      if(epoch.current!==id)return;
      setR(record);setTab('Map');setBusy(false);setRaw('');
      try{await remember(record,bytes,pasted);const items=await recentFiles();setRecent(items);}
      catch{if(epoch.current===id)setMessage('Recent files unavailable on this device.');}
    }catch(e){fail(e,id);}
  }
  useEffect(()=>{
    recentFiles().then(setRecent).catch(()=>{});
    if(!Capacitor.isNativePlatform())return;
    const handles=[];let disposed=false;
    (async()=>{
      handles.push(await Documents.addListener('documentStarted',({id})=>{
        if(!disposed && id>native.current.id)native.current={id,ticket:begin()};
      }));
      handles.push(await Documents.addListener('document',p=>{
        if(disposed || p.id<native.current.id)return;
        if(p.id>native.current.id)native.current={id:p.id,ticket:begin()};
        const {ticket}=native.current;if(ticket!==epoch.current)return;
        if(p.error)fail(Error(p.error),ticket);else receive(Uint8Array.from(atob(p.bytes),c=>c.charCodeAt(0)),p.name||'',false,ticket);
      }));
      if(disposed)for(const h of handles)await h.remove();
    })().catch(()=>setError('Document provider unavailable.'));
    return ()=>{disposed=true;handles.forEach(h=>h.remove());};
  },[]);
  function home(){++epoch.current;clear();setBusy(false);setPaste(false);}
  async function choose(){if(!Capacitor.isNativePlatform()){file.current.click();return;}try{await Documents.choose();}catch{setError('Unable to open the system file picker.');}}
  async function browserFile(e){const f=e.target.files[0];e.target.value='';if(!f)return;const id=begin();try{if(f.size>MAX_BYTES)throw Error('File exceeds 4 MiB.');await receive(new Uint8Array(await f.arrayBuffer()),f.name,false,id);}catch(e){fail(e,id);}}
  function focusFeature(f,target='Features'){setSel(f.id);setSelection(null);setTab(target);window.scrollTo(0,0);}
  function featureSeq(f,anchor){setSel(f.id);setSelection({feature:f,ranges:f.segments.map(s=>[s.start,s.end]),anchor,label:featureName(f)});setTab('Sequence');window.scrollTo(0,0);}
  function focusHit(h,target){setSel(null);setSelection({ranges:intervalsFor(h.start,h.end,r.sequence_length),anchor:h.start,label:(h.start+1)+'–'+h.end+' bp'});setTab(target);window.scrollTo(0,0);}
  function back(){if(document.querySelector('.fullMap')){window.dispatchEvent(new Event('pocket-close-full'));return true;}if(settings){setSettings(false);return true;}if(r||paste||error){home();return true;}return false;}
  useEffect(()=>{window.pocketBack=back;return ()=>{delete window.pocketBack;};});
  function changePref(v){setPref(v);try{localStorage.setItem('pocket-language',v);}catch{}}
  const detail=selected&&<Detail record={r} f={selected} onSequence={featureSeq} onMap={f=>focusFeature(f,'Map')} notify={setMessage}/>;
  const displayedError=error&&t(error);
  return <Language.Provider value={t}><main><header><button className="brandBtn" aria-label={brand.short+' '+t('Library')} onClick={()=>{home();setSettings(false);}}><span className="brand"><i aria-hidden="true">◌</i> {brand.short}</span></button>
    <div className="actions">{r&&<button onClick={choose}>{t('Open file')}</button>}<button className="settingsBtn" aria-label={t('Settings')} onClick={()=>setSettings(!settings)}>⚙</button></div></header>
    {settings&&<section className="settings"><label>{t('Language')}<select value={pref} onChange={e=>changePref(e.target.value)}><option value="auto">{t('System default')}</option><option value="en">English</option><option value="zh">简体中文</option></select></label><button onClick={()=>setSettings(false)}>{t('Close')}</button></section>}
    {settings&&<ReleaseInfo lang={lang} onClear={()=>{home();setRaw('');setRecent([]);}}/>}
    {!Capacitor.isNativePlatform()&&<input hidden type="file" ref={file} onChange={browserFile}/>}
    {error&&<p className="error" role="alert">{lang==='zh'&&displayedError===error?t('Invalid document')+' · ':''}{displayedError}</p>}{busy&&<p role="status">{t('Opening document…')}</p>}
    {!r&&!busy&&<><section className="intro"><h1>{t('Sequence library')}</h1><p>{t('Open a SnapGene, GenBank or FASTA file.')}</p><div className="actions"><button className="primary" onClick={choose}>{t('Open file')}</button><button onClick={()=>{setPaste(!paste);setError('');}}>{t('Paste sequence')}</button></div></section>
      {paste&&<form onSubmit={e=>{e.preventDefault();receive(new TextEncoder().encode(raw),'',true);}}><label htmlFor="raw">{t('DNA sequence')}</label><textarea id="raw" value={raw} maxLength={MAX_BYTES} onChange={e=>setRaw(e.target.value)} autoFocus/><button className="primary" disabled={!raw.trim()}>{t('View sequence')}</button></form>}
      <section><h2>{t('Recent files')}</h2>{!recent.length&&<p>{t('Files you open appear here.')}</p>}{recent.map(x=><button className="row" key={x.key} onClick={()=>receive(x.bytes,x.name,x.paste)}><strong>{x.paste?t(x.title):x.title}</strong><small>{x.format} · {x.length.toLocaleString()} bp</small></button>)}</section></>}
    {r&&<><section className="record"><small className="eyebrow">{t(r.source_format)}</small><h1>{r.name==='Pasted sequence'&&!r.source_filename?t(r.name):r.name}</h1><p>{r.sequence_length.toLocaleString('en-US')} bp · {t(r.topology==='unknown'?'Topology unknown':r.topology)} · {r.features.length} {t(r.features.length===1?'feature':'features')}</p></section>
      <nav aria-label={lang==='zh'?'记录页面':'Record sections'}>{tabs.map(k=><button key={k} aria-current={tab===k?'page':undefined} onClick={()=>{setTab(k);setMessage('');}}>{t(k)}</button>)}</nav>
      <section className="panel" key={r.source_sha256}>
      {tab==='Map'&&<><MapView record={r} selected={selected} ranges={selection?.feature?empty:selection?.ranges||empty} onSelect={f=>focusFeature(f,'Map')}/>{selected&&<>{detail}<button onClick={()=>setTab('Features')}>{t('View feature')}</button></>}</>}
      {tab==='Overview'&&<><h2>{t('Quick facts')}</h2><small>{t('Source annotation')}</small>{r.description&&<p className="annotationDescription">{plain(r.description)}</p>}<div className="factsGrid">{Object.entries(groups).map(([k,v])=><div className="fact" key={k}><h3>{t(k)}</h3>{v.length?v.map(({f,text})=><button key={f.id} onClick={()=>focusFeature(f)}>{text}</button>):<small>{t('Unannotated')}</small>}</div>)}</div></>}
      {tab==='Features'&&<Features record={r} selected={selected} detail={detail} onFeature={focusFeature}/>}
      {tab==='Sequence'&&<Sequence record={r} selection={selection} setSelection={setSelection} notify={setMessage}/>}
      {tab==='Search'&&<Search record={r} query={query} setQuery={setQuery} mode={mode} setMode={setMode} focusFeature={focusFeature} focusHit={focusHit}/>}
      </section></>}{message&&<p role="status" className="toast">{t(message)}</p>}</main></Language.Provider>;
}
createRoot(document.getElementById('root')).render(<App/>);
