import {useEffect,useRef,useState} from 'react';
type Lang='en'|'zh';
const sources=[
 {id:'engineering',tag:'eng',file:'projects.json',en:'Local AI / software',zh:'本地 AI / 軟體',target:'projects',detail:'8ball · RAG · HIS',detailZh:'八號球 · RAG · HIS',value:'software'},
 {id:'clinical',tag:'care',file:'experience.md',en:'Clinical perspective',zh:'臨床視角',target:'experience',detail:'NTU Nursing',detailZh:'臺大護理',value:'clinical'},
 {id:'research',tag:'research',file:'research.bib',en:'Research evidence',zh:'研究證據',target:'research',detail:'Journal of Nursing Education',detailZh:'Journal of Nursing Education',value:'research'}
] as const;
type ID=typeof sources[number]['id'];
const all=sources.map(s=>s.id);
const move=(a:HTMLElement,x:number,y:number,ms:number)=>a.animate([{transform:a.style.transform||'translate(0px,0px)'},{transform:'translate('+x+'px,'+y+'px)'}],{duration:ms,easing:'cubic-bezier(.22,.65,.2,1)',fill:'forwards'});
export function AgentIndex({lang}:{lang:Lang}){
 const zh=lang==='zh',root=useRef<HTMLElement>(null),[run,setRun]=useState(0),[selected,setSelected]=useState<ID[]>(all);
 const [held,setHeld]=useState<ID[]>([]),[playing,setPlaying]=useState(false);
 const [typed,setTyped]=useState<Partial<Record<ID,number>>>({});
 const cancel=useRef<()=>void>(()=>{});
 function include(id:ID){setSelected(prev=>prev.includes(id)?prev:[...prev,id]);}
 function toggle(id:ID){cancel.current();setHeld([]);setPlaying(false);setSelected(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);}
 function open(target:string){const node=document.getElementById(target);node?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});node?.focus({preventScroll:true});}
 useEffect(()=>{
  const mounted=root.current;if(!mounted)return;const el:HTMLElement=mounted;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');if(reduced.matches){setSelected(all);setPlaying(false);return;}
  let stopped=false,started=false;const timers:number[]=[],animations:Animation[]=[];
  const later=(fn:()=>void,ms:number)=>timers.push(window.setTimeout(()=>{if(!stopped)fn();},ms));
  const stop=()=>{stopped=true;timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());observer.disconnect();};
  cancel.current=stop;
  const center=(node:Element)=>{const a=node.getBoundingClientRect(),r=el.getBoundingClientRect();return {x:a.left-r.left+a.width/2,y:a.top-r.top+a.height/2};};
  function begin(){
   if(started||stopped)return;started=true;setPlaying(true);setTyped({engineering:0,clinical:0,research:0});setSelected([]);setHeld([]);
   sources.forEach((s,i)=>{
    const cursor=el.querySelector<HTMLElement>('[data-cursor="'+s.id+'"]'),card=el.querySelector<HTMLElement>('[data-source="'+s.id+'"]'),target=el.querySelector<HTMLElement>('[data-drop="'+s.id+'"]');
    if(!cursor||!card||!target){include(s.id);return;}
    const from=center(card),to=center(target),offset=i*90;
    cursor.dataset.phase='idle';cursor.style.transform='translate('+ (from.x-24)+'px,'+(from.y-22)+'px)';
    later(()=>{cursor.dataset.phase='approach';const a=move(cursor,from.x,from.y,360);animations.push(a);},offset);
    const full=Array.from(zh?s.zh:s.en),detail=Array.from(zh?s.detailZh:s.detail);const length=full.length+detail.length;
    later(()=>{cursor.style.transform='translate('+from.x+'px,'+from.y+'px)';cursor.dataset.phase='typing';},365+offset);
    for(let n=1;n<=length;n++){later(()=>setTyped(old=>({...old,[s.id]:n})),365+offset+Math.round(n*710/length));}
    later(()=>{cursor.style.transform='translate('+from.x+'px,'+from.y+'px)';cursor.dataset.phase='held';setHeld(old=>[...old,s.id]);cursor.getAnimations().forEach(a=>a.cancel());const a=move(cursor,to.x,to.y,670);animations.push(a);},1100+offset);
    later(()=>{cursor.dataset.phase='drop';include(s.id);setHeld(old=>old.filter(id=>id!==s.id));},1800+offset);
    later(()=>{cursor.dataset.phase='done';},2070+offset);
   });
   later(()=>{setPlaying(false);setHeld([]);setSelected(all);},2350);
  }
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){begin();observer.disconnect();}},{threshold:.20});
  observer.observe(el);return stop;
 },[run,lang]);
 return <section ref={root} className={'agent-workspace '+(playing?'swarm-running':'')} aria-label={zh?'協作資料索引':'Collaborative source index'}>
  <div className="swarm-bar"><span className="swarm-path">~/work / profile</span><span className="swarm-note">{zh?'拖曳或選取來源':'drag or select sources'}</span><button type="button" className="swarm-replay" onClick={()=>{cancel.current();setPlaying(false);setRun(n=>n+1);}} aria-label={zh?'重播協作動畫':'Replay agent collaboration'}>↻</button></div>
  <div className="swarm-grid">{sources.map(s=><div className={'agent-lane agent-'+s.id} key={s.id}>
    <div className="agent-tab"><span className="agent-dot"/><strong>{s.tag}</strong><span className="agent-file">{s.file}</span><button type="button" className="agent-open" onClick={()=>open(s.target)} aria-label={(zh?'查看 ':'Open ')+(zh?s.zh:s.en)}>↗</button></div>
    <button type="button" draggable data-source={s.id} className={'agent-source '+(held.includes(s.id)?'source-held':'')} aria-label={zh?s.zh:s.en} aria-pressed={selected.includes(s.id)} onClick={()=>toggle(s.id)} onDragStart={e=>{cancel.current();setPlaying(false);setHeld([]);e.dataTransfer.setData('text/plain',s.id);e.dataTransfer.effectAllowed='copy';}}>
      <span className="source-grip" aria-hidden="true">⠿</span><span className="source-text"><strong className="source-typing" aria-label={zh?s.zh:s.en}><span className="typing-reserve" aria-hidden="true">{zh?s.zh:s.en}</span><span className="typed-word" aria-hidden="true">{playing?Array.from(zh?s.zh:s.en).slice(0,typed[s.id]??0).join(''):zh?s.zh:s.en}</span></strong><small className="source-typing" aria-label={zh?s.detailZh:s.detail}><span className="typing-reserve" aria-hidden="true">{zh?s.detailZh:s.detail}</span><span className="typed-word" aria-hidden="true">{playing?Array.from(zh?s.detailZh:s.detail).slice(0,Math.max(0,(typed[s.id]??0)-Array.from(zh?s.zh:s.en).length)).join(''):zh?s.detailZh:s.detail}</span></small></span><span className="source-check">{selected.includes(s.id)?'[+]':'[ ]'}</span>
    </button>
   </div>)}</div>
  <div className="swarm-merge" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';}} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain') as ID;if(all.includes(id)){cancel.current();setPlaying(false);include(id);}}}>
   <span className="merge-mark" aria-hidden="true">[Σ]</span>
   <div className="merge-slots">{sources.map(s=><button key={s.id} type="button" data-drop={s.id} className={'merge-slot '+(selected.includes(s.id)?'is-filled':'')} onClick={()=>toggle(s.id)} aria-pressed={selected.includes(s.id)}>{selected.includes(s.id)?(zh?s.zh:s.value):'···'}</button>)}</div>
   <span className="merge-source">{selected.length}/3</span>
  </div>
  {sources.map(s=><div key={s.id} data-cursor={s.id} data-phase="idle" className={'swarm-cursor agent-'+s.id} aria-hidden="true"><svg viewBox="0 0 16 20" width="15" height="19"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" fill="currentColor" stroke="var(--paper)" strokeWidth="1.1" strokeLinejoin="round"/></svg><span className="cursor-tag">{s.tag}</span><span className="cursor-cargo">{zh?s.zh:s.value}</span></div>)}
 </section>;
}
