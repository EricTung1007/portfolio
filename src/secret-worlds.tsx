import {useEffect,useRef,useState} from 'react';
import {getPost} from './posts.js';
type Lang='en'|'zh';
// Seven things this portfolio keeps coming back to. Each star opens the real page or article it names.
const stars:{x:number;y:number;g:string;name:string;zh:string;href:string;slug?:string;note?:{en:string;zh:string}}[]=[
 {x:10,y:48,g:'+',name:'care',zh:'臨床',href:'#/portfolio',note:{en:'Registered nurse, and the clinical perspective behind everything else here.',zh:'護理師，也是這裡其他一切背後的臨床視角。'}},
 {x:25,y:24,g:'*',name:'local',zh:'本地運算',href:'#/chat',note:{en:'Local AI. The model runs in your browser, on your own device.',zh:'本地 AI。模型在你的瀏覽器、你自己的裝置上執行。'}},
 {x:45,y:38,g:'@',name:'minerva',zh:'Minerva',href:'#/writing/minervas-den-architecture',slug:'minervas-den-architecture'},
 {x:66,y:16,g:'+',name:'memory',zh:'記憶',href:'#/writing/ouroboros-continual-autoresearch-memory-2026-11-22',slug:'ouroboros-continual-autoresearch-memory-2026-11-22'},
 {x:84,y:42,g:'*',name:'42',zh:'42',href:'#/writing/.answer',note:{en:'0x2A. An answer, read as a byte.',zh:'0x2A。把一個答案當成一個位元組來讀。'}},
 {x:62,y:75,g:'*',name:'research',zh:'研究',href:'#/writing/research-agenda-agentic-rag',slug:'research-agenda-agentic-rag'},
 {x:30,y:77,g:'+',name:'inference',zh:'推論',href:'#/writing/local-inference-32gb',slug:'local-inference-32gb'}
];
const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,2],[5,6],[6,0]];
// The lines a visitor has walked are kept in this browser (cleared by `forget --confirm`), so the sky is still drawn when they return.
const KEY='eric_dream_v1';
const readTraced=():{key:string;from:number;to:number}[]=>{try{const v=JSON.parse(localStorage.getItem(KEY)??'[]');return Array.isArray(v)?v.filter(e=>edges.some(([a,b])=>a===e?.from&&b===e?.to||a===e?.to&&b===e?.from)).map(e=>({key:Math.min(e.from,e.to)+':'+Math.max(e.from,e.to),from:e.from,to:e.to})):[];}catch{return [];}};
const writeTraced=(v:{from:number;to:number}[])=>{try{localStorage.setItem(KEY,JSON.stringify(v.map(({from,to})=>({from,to}))));}catch{/* storage optional */}};
const edgeKey=(a:number,b:number)=>Math.min(a,b)+':'+Math.max(a,b);
export function Dream({lang}:{lang:Lang}){
 const zh=lang==='zh',coarse=()=>matchMedia('(pointer:coarse)').matches;
 const [saved]=useState(readTraced);
 const [selected,setSelected]=useState<number|null>(null),[shown,setShown]=useState<number|null>(null),[traced,setTraced]=useState(saved),[fresh,setFresh]=useState<string[]>([]);
 const [visited,setVisited]=useState<number[]>(()=>[...new Set(saved.flatMap(e=>[e.from,e.to]))]),[finished,setFinished]=useState<'restored'|'now'|null>(saved.length===edges.length?'restored':null);
 const last=useRef<number|null>(null);
 const visit=(next:number)=>{
  setSelected(next);setShown(next);setVisited(v=>v.includes(next)?v:[...v,next]);
  const prev=last.current;
  if(prev!==null&&prev!==next&&edges.some(([a,b])=>a===prev&&b===next||a===next&&b===prev)){
   const key=edgeKey(prev,next);
   if(!traced.some(e=>e.key===key)){const nextTraced=[...traced,{key,from:prev,to:next}];setTraced(nextTraced);setFresh(f=>[...f,key]);writeTraced(nextTraced);if(nextTraced.length===edges.length)setFinished('now');}
  }
  last.current=next;
 };
 const info=(i:number)=>{const s=stars[i],post=s.slug?getPost(s.slug,lang):undefined;return {name:zh?s.zh:s.name,line:post?post.title:s.note?s.note[lang]:'',meta:post?post.date+' · '+post.minutes+' min':''};};
 const card=shown===null?null:info(shown);
 const tagline=zh?'以臨床視角開發本地 AI 與軟體。':'Building local AI and software with a clinical perspective.';
 return <main className="shell writing reading dream-page"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><h1>.dream</h1>
 <div className="dream-field" data-traced={traced.length} data-complete={finished?'1':'0'} data-finished={finished??''} onPointerLeave={()=>{if(matchMedia('(hover:hover)').matches)setSelected(null);}}>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  {edges.map(([a,b])=><line key={a+':'+b} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} className={selected===a||selected===b?'lit':traced.some(e=>e.key===a+':'+b)?'traced':''}/>)}
  {traced.map(e=><line key={'ink'+e.key} pathLength={1} x1={stars[e.from].x} y1={stars[e.from].y} x2={stars[e.to].x} y2={stars[e.to].y} className={'ink'+(fresh.includes(e.key)?' fresh':'')}/>)}
 </svg>
 {stars.map((s,i)=><a key={s.name} href={s.href} style={{left:s.x+'%',top:s.y+'%',['--n' as string]:i}} className={'dream-star'+(selected===i?' lit':visited.includes(i)?' visited':'')} aria-label={zh?s.zh:s.name} onPointerEnter={e=>{if(e.pointerType==='mouse')visit(i);}} onFocus={()=>{if(!coarse())visit(i);}} onBlur={()=>{if(matchMedia('(hover:hover)').matches)setSelected(null);}} onClick={e=>{if(coarse()&&selected!==i){e.preventDefault();visit(i);}}}>{s.g}</a>)}
 </div>
 <div className="dream-card" aria-live="polite" data-active={selected!==null?'1':'0'}>
  {finished?<p className="dream-sentence" data-finished={finished} style={{['--chars' as string]:Array.from(tagline).length}}>{tagline}</p>:null}
  <p className="dream-coordinate">{card?<><strong>{card.name}</strong>{card.line?' · '+card.line:''}{card.meta?<span className="muted"> · {card.meta}</span>:null}{selected!==null?<span className="muted"> · {coarse()?(zh?'再點一次開啟':'tap again to open'):(zh?'點擊開啟':'click to open')}</span>:null}</>:<span className="muted">{zh?'沿著連線走過每一顆星':'walk the lines from star to star'}</span>}</p>
  <p className="dream-count muted">{traced.length}/{edges.length} {zh?'條線':'lines'}{finished?' · '+(zh?'星圖完成':'the sky is drawn'):''}</p>
 </div>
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
