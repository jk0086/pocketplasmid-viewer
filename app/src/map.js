import {renderPlasmidSVG,featureColor} from '@carabennemsi/plasmid';
import {featureName} from './query.js';
const esc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const pt=(angle,r)=>[360+r*Math.sin(angle),360-r*Math.cos(angle)];
function maxLabel(text,units) {
  let width=0, result='';
  for(const char of text){
    const step=/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff01-\uff60]|\p{Extended_Pictographic}/u.test(char)?2:1;
    if(width+step>units)return result.trimEnd()+'…';
    result+=char;width+=step;
  }
  return result;
}
function marker(start,end,n,r=219){
  const a=start/n*2*Math.PI,b=end/n*2*Math.PI;
  if(end-start>=n)return '<circle class="matchArc" cx="360" cy="360" r="'+r+'"/>';
  return '<path class="matchArc" d="M'+pt(a,r).join(' ')+' A'+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+pt(b,r).join(' ')+'"/>';
}
export function toRenderedSvg(record,ranges=[]){
  const n=record.sequence_length;
  const mapping=record.features.flatMap((f,i)=>f.segments.map((s,j)=>({rendererId:'F'+String(i+1).padStart(3,'0')+'::seg'+j,canonicalFeatureId:f.id,featureIndex:i,segmentIndex:j,strand:s.strand,canonicalStart:s.start,canonicalEnd:s.end,userStart:s.start+1,userEnd:s.end,color:/^#[\da-f]{6}$/i.test(s.color||'')?s.color:featureColor(featureName(f),f.type).fill,feature:f})));
  const attrs=(m,k)=>'data-fi="'+k+'" data-render-id="'+m.rendererId+'" data-canonical-feature-id="'+esc(m.canonicalFeatureId)+'" data-segment-index="'+m.segmentIndex+'" data-canonical-start="'+m.canonicalStart+'" data-canonical-end="'+m.canonicalEnd+'" data-orientation="'+m.strand+'"';
  const pick=m=>'data-pick-id="'+esc(m.canonicalFeatureId)+'"';
  if(!record.circular){
    const x=b=>24+452*b/n,height=Math.max(100,record.features.length*43+65);
    const pieces=mapping.map((m,k)=>{
      const y=52+43*m.featureIndex,a=x(m.canonicalStart),b=Math.max(a+2,x(m.canonicalEnd)),head=Math.min(8,(b-a)/2);
      const points=m.strand<0?[[a,y],[a+head,y-6],[b,y-6],[b,y+6],[a+head,y+6]]:m.strand>0?[[a,y-6],[b-head,y-6],[b,y],[b-head,y+6],[a,y+6]]:[[a,y-6],[b,y-6],[b,y+6],[a,y+6]];
      return '<g '+attrs(m,k)+'><polygon fill="'+esc(m.color)+'" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+(m.segmentIndex===0?'<text x="24" y="'+(y+23)+'" font-size="15">'+esc(maxLabel(featureName(m.feature),50))+'</text>':'')+'</g>';
    });
    return {mapping,svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 '+height+'"><path d="M24 30H476" stroke="#356357" stroke-width="3"/><text x="24" y="19">1</text><text x="476" y="19" text-anchor="end">'+n+' bp</text>'+ranges.map(([a,b])=>'<path class="matchArc" d="M'+x(a)+' 30H'+x(b)+'"/>').join('')+pieces.join('')+'</svg>'};
  }
  // Use the pinned renderer for lane assignment and directed arrow geometry. Keep labels and hit areas tied to our feature IDs.
  const base=renderPlasmidSVG({name:'',sequence:'A'.repeat(n),circular:true,features:mapping.map(m=>({name:featureName(m.feature).slice(0,64),type:m.feature.type,start:m.userStart,end:m.userEnd,strand:m.strand}))},{size:720,detectFeatures:false,showTicks:false,showCutters:false});
  const parts=[],labels=[],defs=[],external=[],used=new Set();
  for(const path of base.matchAll(/<path class="feature" data-fi="(\d+)"[^>]*?\sd="([^"]+)"/g)){
    const k=Number(path[1]),m=mapping[k],d=path[2],name=featureName(m.feature);
    parts.push('<path class="feature" '+attrs(m,k)+' d="'+d+'" fill="'+esc(m.color)+'"><title>'+esc(name)+'</title></path>');
    const span=(m.canonicalEnd-m.canonicalStart)/n*2*Math.PI,start=m.canonicalStart/n*2*Math.PI,mid=start+span/2;
    if(span<0.18)parts.push('<path class="hitArea" '+pick(m)+' d="'+d+'"/>');
    if(used.has(m.canonicalFeatureId))continue;
    used.add(m.canonicalFeatureId);
    if(span>=0.66){
      const numbers=d.match(/-?\d+(?:\.\d+)?/g),r=Math.hypot(+numbers[0]-360,+numbers[1]-360)-12;
      const flip=Math.cos(mid)<0,a=pt(flip?start+span:start,r),b=pt(flip?start:start+span,r);
      const id='namearc'+k;
      defs.push('<path id="'+id+'" d="M'+a.join(' ')+' A'+r+' '+r+' 0 '+(span>Math.PI?1:0)+' '+(flip?0:1)+' '+b.join(' ')+'"/>');
      labels.push('<text class="arcText" '+pick(m)+'><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(maxLabel(name,Math.max(3,Math.floor(r*span/10))))+'</textPath></text>');
    }else external.push({m,name,mid,k});
  }
  for(const upper of [true,false]){
    const items=external.filter(v=>(Math.cos(v.mid)>=0)===upper).sort((a,b)=>Math.sin(a.mid)-Math.sin(b.mid));
    const shown=items.length<=3?items:[items[0],items[Math.floor(items.length/2)],items.at(-1)];
    shown.forEach((v,i)=>{
      const x=shown.length===1?360:185+i*350/(shown.length-1),y=upper?126:600;
      const anchor=pt(v.mid,214),elbow=pt(v.mid,224);
      labels.push('<g class="outerLabel" '+pick(v.m)+'><polyline points="'+[anchor,elbow,[x,upper?y+5:y-15]].map(p=>p.join(',')).join(' ')+'"/><text x="'+x+'" y="'+y+'" text-anchor="middle">'+esc(maxLabel(v.name,16))+'</text></g>');
    });
  }
  const ticks=Array.from({length:8},(_,i)=>{
    const at=Math.round(n*i/8);if(i&&at===n)return '';const a=at/n*Math.PI*2,p=pt(a,215),q=pt(a,207),l=pt(a,198);
    return '<path d="M'+p.join(' ')+' L'+q.join(' ')+'" stroke="#6d837b"/><text class="tick" x="'+l[0]+'" y="'+l[1]+'">'+at+'</text>';
  });
  const center='<text class="ringName" x="360" y="354">'+esc(maxLabel(record.name,18))+'</text><text class="ringLength" x="360" y="380">'+n.toLocaleString('en-US')+' bp</text>';
  return {mapping,svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="96 96 528 528"><defs>'+defs.join('')+'</defs><circle cx="360" cy="360" r="216" fill="none" stroke="#466a60" stroke-width="3"/>'+ticks.join('')+parts.join('')+labels.join('')+ranges.map(([a,b])=>marker(a,b,n)).join('')+center+'</svg>'};
}
