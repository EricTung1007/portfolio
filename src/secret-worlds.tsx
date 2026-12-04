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
 const [selected,setSelected]=useState<number|null>(null),[visited,setVisited]=useState<number[]>([]),[traced,setTraced]=useState<string[]>([]);const last=useRef<number|null>(null);
 const visit=(next:number)=>{setSelected(next);setVisited(v=>v.includes(next)?v:[...v,next]);const prev=last.current;if(prev!==null&&prev!==next){const link=edges.find(([a,b])=>a===prev&&b===next||a===next&&b===prev);if(link){const key=link.join(':');setTraced(v=>v.includes(key)?v:[...v,key]);}}last.current=next;};
 const active=selected===null?null:stars[selected];
 return <main className="shell writing reading dream-page"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><h1>.dream</h1>
 <div className="dream-field" onPointerLeave={()=>{if(matchMedia('(hover:hover)').matches)setSelected(null);}}>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{edges.map(([a,b])=><line key={a+':'+b} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} className={selected===a||selected===b?'lit':traced.includes(a+':'+b)?'traced':''}/>)}</svg>
 {stars.map((s,i)=><a key={s.name} href={s.href} style={{left:s.x+'%',top:s.y+'%'}} className={'dream-star'+(selected===i?' lit':visited.includes(i)?' visited':'')} aria-label={lang==='zh'?s.zh:s.name} onPointerEnter={e=>{if(e.pointerType==='mouse')visit(i);}} onFocus={()=>{if(!matchMedia('(pointer:coarse)').matches)visit(i);}} onBlur={()=>{if(matchMedia('(hover:hover)').matches)setSelected(null);}} onClick={e=>{if(matchMedia('(pointer:coarse)').matches&&selected!==i){e.preventDefault();visit(i);}}}>{s.g}</a>)}
 <span className="dream-coordinate">{active?(lang==='zh'?active.zh:active.name)+(matchMedia('(pointer:coarse)').matches?' · '+(lang==='zh'?'再點一次開啟':'tap again to open'):''):' . . . '}</span></div>
 </main>;
}
const history=[
 {date:'2026-11-24',sha:'3a60208900cca7993a11503aa9d15fef3eb439fc',en:'Portfolio home / Browser-native AI',zh:'作品集首頁 / 瀏覽器端 AI'},
 {date:'2026-12-02',sha:'a66caa5f4a1a727dae85e02eb7b257830c64f4a7',en:'ASCII workbench / interactive portrait',zh:'ASCII 工作台 / 互動肖像'},
 {date:'2026-12-03',sha:'b4cb791a42381f73ea302abd7d0a5fefb7ff816a',en:'Terminal editorial / quaternion eight ball',zh:'終端機排版 / 四元數八號球'},
 {date:'2026-12-03',sha:'1f2f409d2f9aff1294ee697955001cf60438a52d',en:'Hidden terminal / 0x2A',zh:'隱藏終端機 / 0x2A'}
];
function HistoryFrame({sha,date,url,position,active,onReady,onRef}:{sha:string;date:string;url:string;position?:{hash:string;y:number};active:boolean;onReady:(sha:string)=>void;onRef:(sha:string,node:HTMLIFrameElement|null)=>void}){
 const initial=useRef({src:url+(position?.hash??''),position}),restored=useRef(false);
 return <iframe ref={node=>onRef(sha,node)} title={'Portfolio '+date+' / '+sha.slice(0,7)} src={initial.current.src} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads" tabIndex={active?0:-1} aria-hidden={!active} data-history-active={active} onLoad={e=>{const pos=initial.current.position;if(!restored.current&&pos){restored.current=true;try{const w=e.currentTarget.contentWindow;if(w){if(w.location.hash!==pos.hash)w.location.hash=pos.hash;w.requestAnimationFrame(()=>w.requestAnimationFrame(()=>w.scrollTo(0,pos.y)));}}catch{}}onReady(sha);}}/>;
}
export function HistoryArchive({lang}:{lang:'en'|'zh'}){
 const [i,setI]=useState(history.length-1),v=history[i],wanted=useRef(v.sha);wanted.current=v.sha;
 const frames=useRef(new Map<string,HTMLIFrameElement>()),positions=useRef(new Map<string,{hash:string;y:number}>());
 const [manifest,setManifest]=useState<Record<string,{available:boolean;path?:string}>|null>(null),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState('');
 const selectRevision=(next:number)=>{if(next===i)return;for(const [sha,frame] of frames.current){try{const w=frame.contentWindow;if(w)positions.current.set(sha,{hash:w.location.hash,y:w.scrollY});}catch{}}wanted.current=history[next].sha;setI(next);};
 useEffect(()=>{const c=new AbortController();fetch(import.meta.env.BASE_URL+'history-archive.json',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('archive unavailable');return r.json();}).then(x=>setManifest(x.snapshots??{})).catch(e=>{if(e.name!=='AbortError')setFailed(true);});return()=>c.abort();},[]);
 const available=(sha:string)=>!!manifest?.[sha]?.available,url=available(v.sha)?import.meta.env.BASE_URL+'archive/'+v.sha+'/index.html':null;
 const previous=history.find(item=>item.sha===loaded&&item.sha!==v.sha&&available(item.sha));
 const revisions=url?[...(previous?[previous]:[]),v]:[];
 return <main className="shell writing reading archive-page"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><h1>git log</h1>
 <input type="range" min={0} max={history.length-1} step={1} value={i} onChange={e=>selectRevision(Number(e.target.value))} aria-label={lang==='zh'?'歷史版本':'Historical revision'}/>
 <nav className="history-ticks" aria-label={lang==='zh'?'版本刻度':'Revision stops'}>{history.map((item,index)=><button key={item.sha} aria-pressed={index===i} onClick={()=>selectRevision(index)}>{String(index+1).padStart(2,'0')} · {item.date.slice(5)}</button>)}</nav>
 <div className="archive-revision"><time dateTime={v.date}>{v.date}</time><h2>{lang==='zh'?v.zh:v.en}</h2><code>{v.sha.slice(0,12)}</code>
 <a href={'https://github.com/EricTung1007/portfolio/tree/'+v.sha} target="_blank" rel="noopener noreferrer">{lang==='zh'?'歷史原始碼':'Source snapshot'} ↗</a><a href={'https://github.com/EricTung1007/portfolio/commit/'+v.sha} target="_blank" rel="noopener noreferrer">git show ↗</a>{i>0&&<a href={'https://github.com/EricTung1007/portfolio/compare/'+history[i-1].sha+'...'+v.sha} target="_blank" rel="noopener noreferrer">git diff ↗</a>}</div>
 <section className="history-preview"><div className="history-preview-toolbar"><span>{lang==='zh'?'歷史實際建置，內容不代表現況。':'Historical build · not current profile information.'}</span>{url&&<a href={url} target="_blank" rel="noopener noreferrer">{lang==='zh'?'開啟完整版本':'Open full revision'} ↗</a>}</div>
 {url?<><div role="status" className="history-preview-status">{loaded===v.sha?'':lang==='zh'?'正在載入歷史介面…':'Loading historical interface…'}</div><div className="history-frames" aria-busy={loaded!==v.sha}>{revisions.map(item=><HistoryFrame key={item.sha} sha={item.sha} date={item.date} url={import.meta.env.BASE_URL+'archive/'+item.sha+'/index.html'} position={positions.current.get(item.sha)} active={item.sha===loaded} onRef={(sha,node)=>{if(node)frames.current.set(sha,node);else frames.current.delete(sha);}} onReady={sha=>{if(wanted.current===sha)setLoaded(sha);}}/>)}</div></>:<p className="scene-note" style={{padding:20}}>{manifest||failed?(lang==='zh'?'此版本的歷史建置尚未產生或建置失敗，可查看原始碼。':'This historical build is unavailable. The original source is linked above.'):(lang==='zh'?'正在查詢歷史建置…':'Checking historical builds…')}</p>}</section>
 </main>;
}
export function MorseSignal(){
 type Unit={on:boolean;duration:number;index:number};
 type Run={text:string;units:Unit[];index:number;remaining:number;deadline:number};
 const timer=useRef(0),run=useRef<Run|null>(null),[signal,setSignal]=useState<{text:string;index:number}|null>(null);
 const clear=()=>{clearTimeout(timer.current);run.current=null;setSignal(null);delete document.documentElement.dataset.morse;};
 useEffect(()=>{
  const schedule=()=>{
   const r=run.current;if(!r||document.hidden)return;
   clearTimeout(timer.current);const unit=r.units[r.index];
   if(!unit){clear();return;}
   if(unit.index>=r.text.length)delete document.documentElement.dataset.morse;else document.documentElement.dataset.morse=unit.on?'on':'off';
   setSignal({text:r.text,index:unit.index});r.deadline=performance.now()+r.remaining;
   timer.current=window.setTimeout(()=>{if(run.current!==r)return;r.index++;r.remaining=r.units[r.index]?.duration??0;schedule();},r.remaining);
  };
  const play=()=>{clear();const code='.... . .-.. .-.. ---',units:Unit[]=[];
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)units.push({on:false,duration:6000,index:code.length});
   else{for(let i=0;i<code.length;i++){const c=code[i];if(c===' '){units.push({on:false,duration:400,index:i});continue;}units.push({on:true,duration:c==='.'?200:600,index:i},{on:false,duration:200,index:i});}units.push({on:false,duration:4000,index:code.length});}
   run.current={text:code,units,index:0,remaining:units[0].duration,deadline:performance.now()+units[0].duration};schedule();
  };
  const visibility=()=>{const r=run.current;if(!r)return;if(document.hidden){clearTimeout(timer.current);r.remaining=Math.max(0,r.deadline-performance.now());delete document.documentElement.dataset.morse;}else schedule();};
  window.addEventListener('portfolio-morse',play);document.addEventListener('visibilitychange',visibility);const key=(e:KeyboardEvent)=>{if(e.key==='Escape')clear();};window.addEventListener('keydown',key);
  return()=>{clearTimeout(timer.current);run.current=null;delete document.documentElement.dataset.morse;window.removeEventListener('portfolio-morse',play);window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 return signal?<aside className="morse-readout" aria-label="Morse signal"><span>{signal.text.slice(0,signal.index)}</span><strong>{signal.text[signal.index]??' / HELLO'}</strong><span className="muted">{signal.text.slice(signal.index+1)}</span><button onClick={clear} aria-label="Stop signal">[x]</button></aside>:null;
}
