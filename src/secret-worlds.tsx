import {useEffect,useRef,useState} from 'react';
const stars=[
 {x:10,y:48,g:'+',name:'care',zh:'臨床',href:'#/portfolio'},
 {x:25,y:24,g:'*',name:'local',zh:'本地運算',href:'#/chat'},
 {x:45,y:38,g:'@',name:'minerva',zh:'Minerva',href:'#/writing/minervas-den-architecture'},
 {x:66,y:16,g:'+',name:'memory',zh:'記憶',href:'#/writing/ouroboros-continual-autoresearch-memory-2026-11-22'},
 {x:84,y:42,g:'*',name:'42',zh:'42',href:'#/writing/.answer'},
 {x:62,y:75,g:'*',name:'research',zh:'研究',href:'#/writing/research-agenda-agentic-rag'},
 {x:30,y:77,g:'+',name:'inference',zh:'推論',href:'#/writing/local-inference-32gb'}
];
const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,2],[5,6],[6,0]];
export function Dream({lang}:{lang:'en'|'zh'}){
 const [selected,setSelected]=useState<number|null>(null);
 const active=selected===null?null:stars[selected];
 return <main className="shell writing reading dream-page"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><h1>.dream</h1>
 <div className="dream-field" onPointerLeave={()=>setSelected(null)}>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{edges.map(([a,b])=><line key={a+':'+b} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} className={selected===a||selected===b?'lit':''}/>)}</svg>
 {stars.map((s,i)=><a key={s.name} href={s.href} style={{left:s.x+'%',top:s.y+'%'}} className={'dream-star'+(selected===i?' lit':'')} aria-label={lang==='zh'?s.zh:s.name} onPointerEnter={()=>setSelected(i)} onFocus={()=>setSelected(i)} onBlur={()=>setSelected(null)}>{s.g}</a>)}
 <span className="dream-coordinate">{active?(lang==='zh'?active.zh:active.name):' . . . '}</span></div>
 </main>;
}
const history=[
 {date:'2026-11-24',sha:'3a60208900cca7993a11503aa9d15fef3eb439fc',en:'Portfolio home / Browser-native AI',zh:'作品集首頁 / 瀏覽器端 AI'},
 {date:'2026-12-02',sha:'a66caa5f4a1a727dae85e02eb7b257830c64f4a7',en:'ASCII workbench / interactive portrait',zh:'ASCII 工作台 / 互動肖像'},
 {date:'2026-12-03',sha:'b4cb791a42381f73ea302abd7d0a5fefb7ff816a',en:'Terminal editorial / quaternion eight ball',zh:'終端機排版 / 四元數八號球'},
 {date:'2026-12-03',sha:'1f2f409d2f9aff1294ee697955001cf60438a52d',en:'Hidden terminal / 0x2A',zh:'隱藏終端機 / 0x2A'}
];
export function HistoryArchive({lang}:{lang:'en'|'zh'}){
 const [i,setI]=useState(history.length-1),v=history[i];
 return <main className="shell writing reading archive-page"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><h1>git log</h1>
 <input type="range" min={0} max={history.length-1} step={1} value={i} onChange={e=>setI(Number(e.target.value))} aria-label={lang==='zh'?'歷史版本':'Historical revision'}/>
 <div className="archive-revision"><time dateTime={v.date}>{v.date}</time><h2>{lang==='zh'?v.zh:v.en}</h2><code>{v.sha.slice(0,12)}</code>
 <a href={'https://github.com/EricTung1007/portfolio/tree/'+v.sha} target="_blank" rel="noopener noreferrer">{lang==='zh'?'歷史原始碼':'Source snapshot'} ↗</a><a href={'https://github.com/EricTung1007/portfolio/commit/'+v.sha} target="_blank" rel="noopener noreferrer">git show ↗</a></div>
 </main>;
}
export function MorseSignal(){
 const timer=useRef(0);
 useEffect(()=>{
  const clear=()=>{clearTimeout(timer.current);delete document.documentElement.dataset.morse;};
  const signal=()=>{clear();const units=[1,1,1,1,1,3,1,1,3,1,3,3,1,1,1,1,1,7];let i=0;const next=()=>{if(i>=units.length){clear();return;}document.documentElement.dataset.morse=i%2===0?'on':'off';timer.current=window.setTimeout(next,units[i++]*140);};if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;next();};
  window.addEventListener('portfolio-morse',signal);return()=>{clear();window.removeEventListener('portfolio-morse',signal);};
 },[]);return null;
}
