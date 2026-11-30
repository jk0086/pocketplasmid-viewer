import React,{useEffect,useMemo,useRef,useState} from 'react';
import {toRenderedSvg} from './map.js';
import {featureName} from './query.js';
import {useT} from './i18n.js';
const initial={z:1,x:0,y:0};
export function MapView({record,selected,onSelect,ranges}){
  const t=useT(),{svg}=useMemo(()=>toRenderedSvg(record,ranges),[record,ranges]);
  const [pose,setPose]=useState(initial),[full,setFull]=useState(false),[near,setNear]=useState([]);
  const points=useRef(new Map()),drag=useRef(false),art=useRef(),area=useRef();
  useEffect(()=>{art.current.querySelectorAll('[data-canonical-feature-id],[data-pick-id]').forEach(el=>el.classList.toggle('picked',(el.dataset.canonicalFeatureId||el.dataset.pickId)===selected?.id));},[selected,svg,full]);
  useEffect(()=>{if(!full)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';const back=e=>{if(e.key==='Escape')setFull(false);};const close=()=>setFull(false);window.addEventListener('keydown',back);window.addEventListener('pocket-close-full',close);return ()=>{document.body.style.overflow=old;window.removeEventListener('keydown',back);window.removeEventListener('pocket-close-full',close);};},[full]);
  function zoom(factor,at={x:0,y:0}){setPose(p=>{const z=Math.max(1,Math.min(7,p.z*factor)),r=z/p.z;return z===1?initial:{z,x:at.x+(p.x-at.x)*r,y:at.y+(p.y-at.y)*r};});}
  function move(e){
    const map=points.current,prev=map.get(e.pointerId);if(!prev)return;
    const next={x:e.clientX,y:e.clientY,start:prev.start};
    if(Math.hypot(next.x-prev.start.x,next.y-prev.start.y)>5)drag.current=true;
    if(map.size===2){drag.current=true;const other=[...map.entries()].find(([id])=>id!==e.pointerId)[1],rect=area.current.getBoundingClientRect();
      const d=Math.hypot(prev.x-other.x,prev.y-other.y);if(d>2)zoom(Math.hypot(next.x-other.x,next.y-other.y)/d,{x:(next.x+other.x)/2-rect.left-rect.width/2,y:(next.y+other.y)/2-rect.top-rect.height/2});
    }else if(drag.current)setPose(p=>p.z===1?p:{...p,x:p.x+next.x-prev.x,y:p.y+next.y-prev.y});
    map.set(e.pointerId,next);
  }
  function select(id){const f=record.features.find(v=>v.id===id);if(f)onSelect(f);setNear([]);}
  function up(e){
    const map=points.current;map.delete(e.pointerId);if(map.size||drag.current)return;
    const ids=new Set();for(const el of document.elementsFromPoint(e.clientX,e.clientY)){
      if(!art.current.contains(el))continue;const n=el.closest('[data-pick-id],[data-canonical-feature-id]');if(n)ids.add(n.dataset.pickId||n.dataset.canonicalFeatureId);
    }
    if(ids.size===1)select([...ids][0]);else setNear([...ids]);
  }
  return <div className={'mapShell'+(full?' fullMap':'')}><div className="mapTools"><strong>{t(record.circular?'Circular map':'Linear map')}</strong><button aria-label={t('Zoom out')} onClick={()=>zoom(1/1.5)}>−</button><button aria-label={t('Zoom in')} onClick={()=>zoom(1.5)}>+</button><button onClick={()=>setPose(initial)}>{t('Fit')}</button><button onClick={()=>setFull(!full)}>{t(full?'Exit full screen':'Full screen')}</button></div>
    <div className={'mapViewport'+(record.circular?'':' linear')} ref={area}
      onPointerDown={e=>{if(!points.current.size)drag.current=false;const p={x:e.clientX,y:e.clientY};points.current.set(e.pointerId,{...p,start:p});e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={move} onPointerCancel={e=>points.current.delete(e.pointerId)} onPointerUp={up}>
      <div className="art" ref={art} style={{transform:'translate('+pose.x+'px,'+pose.y+'px) scale('+pose.z+')'}} dangerouslySetInnerHTML={{__html:svg}}/></div>
    {!!near.length&&<div className="candidates"><small>{t('Nearby features')}</small>{near.map(id=><button key={id} onClick={()=>select(id)}>{featureName(record.features.find(f=>f.id===id))}</button>)}</div>}
    {record.features.length>0&&<div className="legend">{record.features.map(f=><button key={f.id} aria-pressed={selected?.id===f.id} onClick={()=>select(f.id)}><i style={{background:f.segments[0].color||'#37816d'}}/>{featureName(f)}</button>)}</div>}
    {full&&selected&&<p>{featureName(selected)} · {selected.total_length} bp</p>}</div>;
}
