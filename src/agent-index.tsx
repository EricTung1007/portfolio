import {useEffect,useRef,useState} from 'react';
import {knowledge} from './data.js';
type Lang='en'|'zh';
const lanes=[
 {key:'engineering',tag:'eng',label:'engineering',zh:'工程',file:'projects.json',target:'projects',rows:[['read','8ball / Core ML','八號球 / Core ML'],['index','RAG + clinical HIS','RAG + 臨床 HIS']],result:()=>String(knowledge.projects.length).padStart(2,'0')+' projects'},
 {key:'clinical',tag:'care',label:'clinical',zh:'臨床',file:'experience.md',target:'experience',rows:[['read','NTU Nursing','臺大護理'],['map','bedside workflows','臨床照護流程']],result:()=> 'clinical context'},
 {key:'research',tag:'research',label:'research',zh:'研究',file:'research.bib',target:'research',rows:[['read','nursing education','護理教育'],['cite','peer-reviewed work','同儕審查論文']],result:()=>String(knowledge.publications?.length??0).padStart(2,'0')+' publication'},
] as const;
export function AgentIndex({lang}:{lang:Lang}){
 const [run,setRun]=useState(0),[playing,setPlaying]=useState(false);
 const zh=lang==='zh',root=useRef<HTMLElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');if(reduced.matches){setPlaying(false);return;}
  // Run once only when the workspace is actually visible. No network/model work.
  let timer=0,started=false;
  const begin=()=>{if(started)return;started=true;setPlaying(true);timer=window.setTimeout(()=>setPlaying(false),2450);};
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){begin();observer.disconnect();}},{threshold:.15});
  observer.observe(el);
  return()=>{observer.disconnect();window.clearTimeout(timer);};
 },[run,lang]);
 function open(target:string){
  const node=document.getElementById(target);node?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});node?.focus({preventScroll:true});
 }
 return <section ref={root} className={'agent-workspace '+(playing?'swarm-running':'')} aria-label={zh?'作品集協作索引':'Collaborative portfolio index'}>
  <div className="swarm-bar"><span className="swarm-path">~/work <span>/</span> profile</span><span className="swarm-note">{zh?'資料組合示意':'profile assembly · replay'}</span><button className="swarm-replay" type="button" onClick={()=>{setPlaying(false);setRun(n=>n+1);}} aria-label={zh?'重播協作動畫':'Replay agent collaboration'}>↻ {zh?'重播':'replay'}</button></div>
  <div className="swarm-grid" key={run+'-'+lang}>
   {lanes.map((lane,i)=><a className={'agent-lane agent-'+lane.key} key={lane.key} href={'#'+lane.target} onClick={e=>{e.preventDefault();open(lane.target);}}>
    <div className="agent-tab"><span className="agent-dot"/><strong>{lane.tag}</strong><span className="agent-file">{lane.file}</span><span className="agent-arrow">↗</span></div>
    <div className="agent-editor">
     {lane.rows.map((row,n)=><div className={'agent-line line-'+n} key={row[0]}><span className="agent-line-no">0{n+1}</span><span className="agent-op">{row[0]}</span><span className="agent-typing"><span className="agent-detail">{row[zh?2:1]}</span><span className="agent-caret" aria-hidden="true"/></span></div>)}
     <div className="agent-selection" aria-hidden="true"/>
     <span className="agent-pointer" aria-hidden="true"><svg viewBox="0 0 16 20" width="15" height="19" fill="currentColor"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" stroke="var(--paper)" strokeWidth="1.1" strokeLinejoin="round"/></svg><span>{lane.tag}</span></span>
    </div>
    <div className="agent-result"><span className="agent-done" aria-hidden="true">[+]</span><span>{zh?lane.zh:lane.label}</span><span className="agent-summary">{lane.result()}</span></div>
    <span className="agent-wire" aria-hidden="true"><i/></span>
   </a>)}
  </div>
  <div className="swarm-merge"><span className="merge-mark" aria-hidden="true">[Σ]</span><span className="merge-copy">{zh?'臨床知識 + 本地 AI + 實際開發':'clinical knowledge + local AI + shipped software'}</span><span className="merge-source">profile</span></div>
 </section>;
}
