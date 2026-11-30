import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {intervalsFor,featureBases,copyText} from './query.js';
import {reverseComplement} from './parser.js';
import {useT} from './i18n.js';

const ROW=30,HEIGHT=25;
export function Sequence({record,selection,setSelection,notify}){
  const t=useT(), length=record.sequence_length;
  const box=useRef(null);
  const [top,setTop]=useState(0),[position,setPosition]=useState('1'),[start,setStart]=useState('1'),[end,setEnd]=useState(String(length));
  const [error,setError]=useState(''),[reverse,setReverse]=useState(false),[height,setHeight]=useState(300);
  const ranges=selection?.ranges||[];
  const total=Math.ceil(length/ROW),first=Math.max(0,Math.floor(top/HEIGHT)-3),last=Math.min(total,first+Math.ceil(height/HEIGHT)+7);
  function jump(base){if(box.current)box.current.scrollTop=Math.floor((base-1)/ROW)*HEIGHT;}
  useLayoutEffect(()=>{if(selection){jump(selection.anchor+1);setPosition(String(selection.anchor+1));setStart(String(selection.ranges[0][0]+1));setEnd(String(selection.ranges.at(-1)[1]));setReverse(false);}},[selection]);
  useEffect(()=>{const ro=new ResizeObserver(([entry])=>setHeight(entry.contentRect.height));ro.observe(box.current);return ()=>ro.disconnect();},[]);
  function valid(v){return /^[0-9]+$/.test(v)&&Number(v)>=1&&Number(v)<=length;}
  function select(e){
    e.preventDefault();
    if(!valid(start)||!valid(end)||(+end<+start&&!record.circular)){setError(t('Enter a valid interval.'));return;}
    setError('');setSelection({ranges:intervalsFor(+start-1,+end,length),anchor:+start-1,label:''});
  }
  const selected=React.useMemo(()=>selection?.feature?featureBases(record,selection.feature):ranges.map(([a,b])=>record.sequence.slice(a,b)).join(''),[selection,record]);
  const selectedText=React.useMemo(()=>reverse?reverseComplement(selected):selected,[reverse,selected]);
  async function copy(s){notify(t(await copyText(s)?'Sequence copied.':'Copy unavailable.'));}
  const rows=[];
  for(let i=first;i<last;i++){
    const from=i*ROW,bases=record.sequence.slice(from,from+ROW);
    rows.push(<div className="seqRow" key={i} data-start={from} style={{top:i*HEIGHT}}>
      <span>{from+1}</span><code>{[0,10,20].map(block=><i key={block}>{Array.from(bases.slice(block,block+10),(base,j)=>{
        const coord=from+block+j;return <b key={j} className={ranges.some(([a,b])=>a<=coord&&coord<b)?'marked':''}>{base}</b>;
      })}</i>)}</code></div>);
  }
  return <><div className="sectionTitle"><h2>{t('Sequence')}</h2><button onClick={()=>copy(record.sequence)}>{t('Copy full sequence')}</button></div>
    <form className="inlineForm" onSubmit={e=>{e.preventDefault();if(valid(position)){setError('');jump(+position);}else setError(t('Enter a valid interval.'));}}>
      <label>{t('Go to position')}<input inputMode="numeric" value={position} onChange={e=>setPosition(e.target.value)}/></label><button>{t('Go')}</button></form>
    {selection?.label&&<p className="selectionName">{t('Highlighted')} · {selection.label}</p>}
    <div className="seqWindow" ref={box} onScroll={e=>setTop(e.currentTarget.scrollTop)} aria-label={t('Genomic coordinates')} tabIndex={0}><div style={{height:total*HEIGHT,position:'relative'}}>{rows}</div></div>
    <form className="inlineForm" onSubmit={select}><label>{t('Start')}<input inputMode="numeric" value={start} onChange={e=>setStart(e.target.value)}/></label><label>{t('End')}<input inputMode="numeric" value={end} onChange={e=>setEnd(e.target.value)}/></label><button>{t('Select range')}</button></form>
    {error&&<p role="alert" className="error">{error}</p>}
    {selected&&<div className="selectionBox"><strong>{t('Selected sequence')} · {selected.length.toLocaleString()} bp</strong>
    <label className="check"><input type="checkbox" checked={reverse} onChange={e=>setReverse(e.target.checked)}/>{t('Reverse complement')}</label><code className="preview">{selectedText.slice(0,120)}{selectedText.length>120?'…':''}</code><button onClick={()=>copy(selectedText)}>{t('Copy selection')}</button></div>}</>;
}
