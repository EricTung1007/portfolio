import {ChatPanel as Chat} from './components/ChatPanel.js';
import {mountBuildAgents} from './build-agents.js';
import {syncTerminalViewport} from './terminal-viewport.js';
import {useEffect,useLayoutEffect,useState,useRef,useCallback,type MutableRefObject,type Dispatch,type SetStateAction} from 'react';
import type {TerminalMessage} from './terminal-history.js';
import {SecretScenes,VisitMemory,ProfileBlame} from './secret-scenes.js';
import {discover,discovered} from './visitor-memory.js';
import {ProfileIdentity} from './profile-identity.js';
import {applyTheme} from './theme-shift.js';
import {holdReadingAnchor} from './reading-anchor.js';
import {registerWeeklyRows,registerWeeklyFiles} from './virtual-shell.js';
import {BuildText,suppressBuildAnimation} from './build-text.js';
import {captureLanguageText,playLanguageScramble,settleLanguageScramble} from './language-scramble.js';
import {CursorTrace} from './cursor-trace.js';
import {knowledge} from './data.js';
import {localizedKnowledge} from './localization.js';
import {getPosts,getPost,loadPosts,postsLoaded,viewNeedsPosts} from './posts.js';
import {ArticleBody} from './article-body.js';
import {FooterPrompt,HiddenAnswer,type TerminalAIBridge} from './hidden-terminal.js';
import {Dream,HistoryArchive,MorseSignal} from './secret-worlds.js';
import {deviceFilename} from './platform-filename.js';
import {writeTabTitle} from './tab-title.js';
import {startFavicon,setFaviconLoad} from './dynamic-favicon.js';
import type {GravityMode,GravitySession} from './gravity-world.js';
import {requestTiltPermission} from './gravity-sensor.js';
import type {BallStream} from './eight-ball.js';
import {PersistentBall} from './persistent-ball.js';
import {type Topic,setRouteTopic,topicOfPost,topicOfSearch,sealBall,LISTED_TOPICS} from './ball-topic.js';
import {BootScreen,shouldBoot} from './boot-screen.js';
import {assembleRoute} from './route-assembly.js';
import {GLYPH_LIMIT} from './ball-behavior.js';
import {HiddenLayer,FooterDetails,MoonGlyph,moonTitle,PrintSheet,ArticleEnd,NotFound,zoneNote,minutesNote} from './hidden-layer.js';
import './terminal-portfolio.css';
const topicCaption=(topic:string,lang:Lang)=>topic==='ouroboros'?t(lang,'The serpent that eats its own tail. Project Ouroboros asks whether an AI can improve its own local model.','咬住自己尾巴的蛇。Ouroboros 專案問：AI 能不能改進自己的本地模型？'):t(lang,"The thinker. Minerva's Den is a local-first AI research system on a small computer.",'沉思者。Minerva\'s Den 是一個跑在小電腦上、以本地為先的 AI 研究系統。');
type Lang='en'|'zh';
registerWeeklyRows(lang=>getPosts(lang).map(p=>p.date+' | '+p.title).join('\n'));
registerWeeklyFiles(lang=>getPosts(lang));
type View='home'|'chat'|'weekly'|`post:${string}`|`missing:${string}`;
// Only model initialization/weights remain lazy; route workers carry the real interface.
const t=(l:Lang,en:string,zh:string)=>l==='zh'?zh:en;
const base=import.meta.env.BASE_URL;
const cv=(l:Lang)=>base+(l==='zh'?'CV_zh_TW.pdf':'CV.pdf');
export function getView():View{
 const h=location.hash;
 if(h==='#/chat')return 'chat';
 if(h==='#/weekly'||['#/cabinet','#/timeline','#/editorial','#/experiments'].includes(h))return 'weekly';
 if(h.startsWith('#/')&&HIDDEN_ROUTES.has(h.slice(2).toLowerCase().replace(/\/$/,'')))return 'post:.answer';
 if(h.startsWith('#/writing/'))try{return 'post:'+decodeURIComponent(h.slice(10)) as View;}catch{return 'weekly';}
 if(h===''||h==='#'||!h.startsWith('#/')||['#/portfolio','#/home','#/work'].includes(h.replace(/\/$/,'')))return 'home';
 return ('missing:'+h.slice(2)) as View;
}
function Home({lang}:{lang:Lang}){
 const k=localizedKnowledge(lang);
 return <><main className="shell home">
  <section className="intro">
   <div className="intro-copy">
    <div className="prompt"><span>~</span> $ whoami{lang==='zh'&&' · 關於我'}</div>
    <ProfileIdentity lang={lang} base={base}/>
    <p className="current-role"><BuildText lang={lang} text={k.experience[0].role+' / '+k.experience[0].company} delay={180} duration={650}/></p>
    <p className="intro-description"><BuildText lang={lang} text={t(lang,'Building local AI and software with a clinical perspective.','以臨床視角開發本地 AI 與軟體。')} agent="eng" delay={230} duration={850}/></p>
    <div className="hero-links"><a className="primary" href={cv(lang)} target="_blank" rel="noopener noreferrer">[{t(lang,'Read CV','查看履歷')}] ↗</a><a href="#/chat">./{t(lang,'Local AI','本地 AI')} -&gt;</a><a href="mailto:erictung911007@gmail.com">{t(lang,'Contact','聯絡')} ↗</a></div>
   </div>
   <div className="ball-slot" aria-hidden="true"/>
  </section>
  <section id="projects" tabIndex={-1} className="content-section"><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'ls projects','ls 作品')} agent="eng" duration={360}/></h2><span>{String(k.projects.length).padStart(2,'0')} {t(lang,'entries','項')}</span></div>
   {k.projects.map((p,i)=><article className="record" key={p.title}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content" data-provenance={'projects:'+knowledge.projects[i].title}><div className="record-meta"><span>{p.year}</span><span>{p.role}</span></div><h3><BuildText lang={lang} text={p.title} agent="eng" duration={520}/></h3><p><BuildText agent="eng" lang={lang} text={p.description.join(' ')} delay={240} duration={850}/></p><div className="record-stack">{p.stack.map(s=><span key={s}>{s}</span>)}</div></div><div className="record-links"><a href={p.link} target={p.link.startsWith('#/')?undefined:'_blank'} rel="noopener noreferrer">{p.link.startsWith('#/')?t(lang,'Research notes','研究筆記'):p.link.includes('apps.apple.com')?'App Store':'GitHub'} ↗</a>{p.sourceLink&&<a href={p.sourceLink} target="_blank" rel="noopener noreferrer">{t(lang,'Source','原始碼')} ↗</a>}</div></article>)}
  </section>
  <section className="content-section" id="experience" tabIndex={-1}><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'cat experience','cat 工作經歷')} agent="care" duration={360}/></h2><a href={cv(lang)} target="_blank" rel="noopener noreferrer">{t(lang,'Full CV','完整履歷')} ↗</a></div>{k.experience.map((e,i)=><article className="record experience" key={e.company+'|'+e.role+'|'+e.period}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content" data-provenance={'experience:'+knowledge.experience[i].company+'|'+knowledge.experience[i].role}><div className="record-meta">{e.period}</div><h3><BuildText lang={lang} text={e.role} agent="care" duration={520}/></h3><p><BuildText agent="care" lang={lang} text={e.company} delay={160} duration={590}/></p>{e.achievements?.length?<p className="experience-detail"><BuildText agent="care" lang={lang} text={e.achievements.slice(0,2).join(' ')} delay={270} duration={850}/></p>:null}</div></article>)}</section>
  <section className="content-section" id="research" tabIndex={-1}><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'cat research','cat 研究與學歷')} agent="research" duration={360}/></h2><a href={k.profile.contact.orcid} target="_blank" rel="noopener noreferrer">ORCID ↗</a></div>{k.publications?.map((p,i)=><article className="publication" key={p.title} data-provenance={'publications:'+knowledge.publications?.[i]?.title}><div className="record-meta">{p.journal} / {p.year}</div><a href={p.doi} target="_blank" rel="noopener noreferrer"><BuildText lang={lang} text={p.title} agent="research" duration={780}/> ↗</a></article>)}{k.education.map((e,i)=><article className="publication" key={e.institution} data-provenance={'education:'+knowledge.education[i].institution}><div className="record-meta">{t(lang,'Education','教育背景')}</div><h3><BuildText lang={lang} text={e.institution+' / '+e.degree} agent="research" duration={550}/></h3>{e.details?.map((d,i)=><p key={d}><BuildText agent="research" lang={lang} text={d} delay={100+i*60} duration={650}/></p>)}</article>)}</section>
  <section className="content-section"><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'tail weekly','tail 週刊')} agent="profile" duration={380}/></h2><a href="#/weekly">{t(lang,'All writing','所有文章')} -&gt;</a></div>{getPosts(lang).slice(0,3).map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time dateTime={p.date} title={minutesNote(p.date,p.minutes,lang)}>{p.date}</time><span><BuildText lang={lang} text={p.title+(lang==='zh'&&!p.translated?'（英文原文）':'')} duration={650}/></span><span>-&gt;</span></a>)}</section>
 </main><PrintSheet lang={lang}/></>;
}
// Words that lead to the hidden byte. A visitor who looks for what the 42 means finds it by searching the way a visitor searches.
const HIDDEN_QUERIES=new Set(['0x2a','2a','42','101010','0b101010','answer','.answer','byte','bit','位元','位元組','答案']);
// Typed into the address bar: the same words work as a route.
const HIDDEN_ROUTES=new Set(['0x2a','2a','42','101010','answer','.answer']);
function Writing({lang,view,search,setSearch,coverTopic}:{lang:Lang;view:View;search:string;setSearch:(value:string)=>void;coverTopic:string|null}){
 const searchRef=useRef<HTMLInputElement>(null);
 const resultsRef=useRef<HTMLDivElement>(null);
 // An idle, empty grep line offers the hidden word the way a shell offers a history suggestion: dim, in the field, and Tab takes it.
 const [ghost,setGhost]=useState(false);
 useEffect(()=>{setGhost(false);if(view!=='weekly'||search||discovered().includes('01'))return;const timer=window.setTimeout(()=>setGhost(true),8000);return()=>window.clearTimeout(timer);},[view,search]);
 useEffect(()=>{if(view!=='weekly')return;const shortcut=(e:KeyboardEvent)=>{if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return;e.preventDefault();searchRef.current?.focus();};window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);},[view]);
 if(view.startsWith('post:')){
  if(view==='post:.answer')return <HiddenAnswer lang={lang}/>;
  if(view==='post:.dream')return <Dream lang={lang}/>;
  if(view==='post:.history')return <HistoryArchive lang={lang}/>;
  const p=getPost(view.slice(5),lang);
  const found=p?topicOfPost(p):null,articleTopic=found&&LISTED_TOPICS.includes(found)?coverTopic??found:null;
  if(!p)return <main className="shell writing"><a href="#/weekly">← {t(lang,'All writing','所有文章')}</a><h1>{t(lang,'Article not found','找不到文章')}</h1></main>;
  return <main className={"shell writing reading"}><a className="prompt" href="#/weekly">&lt;- {t(lang,'cd weekly','cd 週刊')}</a>{articleTopic&&<p className="topic-line" data-cover="true" data-topic={articleTopic}><span><span>$</span> topic {articleTopic}</span><button type="button" className="topic-link" onClick={()=>{setSearch(articleTopic);location.hash='#/weekly';}}>{t(lang,'all posts on this →','這個主題的所有文章 →')}</button></p>}<div className="record-meta"><time dateTime={p.date} title={minutesNote(p.date,p.minutes,lang)}>{p.date}</time><span>{p.category}</span></div><h1>{p.title}</h1>{lang==='zh'&&!p.translated&&<p className="muted">英文原文</p>}<ArticleBody key={p.slug+':'+lang} body={p.body} lang={lang}/>{p.sources.length>0&&<section className="sources"><h2>{t(lang,'Sources','參考來源')}</h2>{p.sources.map(s=><a key={s} href={s} target="_blank" rel="noopener noreferrer">{s} ↗</a>)}</section>}<ArticleEnd body={p.body} lang={lang}/></main>;
 }
 const terms=search.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
 const other=new Map(getPosts(lang==='zh'?'en':'zh').map(p=>[p.slug,p.title+' '+p.category+' '+p.tags.join(' ')+' '+p.body]));
 const highlight=(value:string)=>{if(!terms.length)return value;const escaped=terms.map(x=>Array.from(x).map(c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join(''));const pattern=new RegExp('('+escaped.join('|')+')','gi');return value.split(pattern).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part);};
 const hiddenMatch=HIDDEN_QUERIES.has(search.trim().normalize('NFKC').toLowerCase());
 const topic=view==='weekly'?topicOfSearch(search):null;
 const excerpt=(body:string)=>{if(!terms.length)return '';const lower=body.toLowerCase(),term=terms.find(t=>lower.includes(t));if(!term)return '';const i=lower.indexOf(term);return (i>44?'…':'')+body.slice(Math.max(0,i-44),i+term.length+72).replace(/\s+/g,' ')+(i+term.length+72<body.length?'…':'');};
 const posts=getPosts(lang).filter(p=>{const hay=(p.title+' '+p.category+' '+p.tags.join(' ')+' '+p.body+' '+(other.get(p.slug)??'')).normalize('NFKC').toLowerCase();return terms.every(term=>hay.includes(term));});
 return <main className="shell writing"><h1>{t(lang,"Eric Tung's Weekly",'Eric 的週刊')}</h1><label className="search-line"><span>{t(lang,'grep','grep 搜尋')}</span><input ref={searchRef} type="search" aria-label={t(lang,'Search articles','搜尋文章')} placeholder={ghost?'0x2a':t(lang,'Search articles','搜尋文章')} data-ghost={ghost||undefined} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(ghost&&!search&&(e.key==='Tab'&&!e.shiftKey||e.key==='ArrowRight')){e.preventDefault();setSearch('0x2a');}else if(e.key==='Escape'&&search){e.preventDefault();setSearch('');}else if(e.key==='ArrowDown'||e.key==='Enter'){const first=resultsRef.current?.querySelector<HTMLAnchorElement>('a');if(first){e.preventDefault();e.key==='Enter'?first.click():first.focus();}}}}/>{search&&<button type="button" className="search-clear" aria-label={t(lang,'Clear search','清除搜尋')} onClick={()=>{setSearch('');searchRef.current?.focus();}}>×</button>}<span aria-live="polite" className="search-count">{posts.length+(hiddenMatch?1:0)}</span></label>{topic&&<section className="topic-stage" data-topic={topic} aria-label={t(lang,'The ball opened on '+topic,'球打開：'+topic)}><div className="stage-head"><span><span>$</span> topic {topic}</span><span>{posts.length} {t(lang,posts.length===1?'post':'posts','篇')}</span></div><div className="ball-slot" aria-hidden="true"/><p className="stage-caption">{topicCaption(topic,lang)}<small>{t(lang,'scroll to turn it','捲動來轉動')}</small></p></section>}{!posts.length&&!hiddenMatch&&<p className="search-empty">{t(lang,'No matching articles. Try another keyword.','沒有符合的文章，請試試其他關鍵字。')}</p>}<div ref={resultsRef} onKeyDown={e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const links=Array.from(resultsRef.current?.querySelectorAll('a')??[]);const i=links.indexOf(document.activeElement as HTMLAnchorElement);if(i<0)return;e.preventDefault();const next=i+(e.key==='ArrowDown'?1:-1);if(next<0)searchRef.current?.focus();else links[Math.min(next,links.length-1)]?.focus();}}>{hiddenMatch&&<a className="post-row hidden-result" href="#/writing/.answer"><time>0x2A</time><div><span>.answer</span><small>101010</small></div><span>-&gt;</span></a>}{posts.map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time dateTime={p.date} title={minutesNote(p.date,p.minutes,lang)}>{p.date}</time><div><span>{highlight(p.title)}</span><small>{highlight(p.category)}{terms.length&&terms.some(term=>!(p.title+' '+p.category+' '+p.tags.join(' ')).normalize('NFKC').toLowerCase().includes(term))?' · '+t(lang,'text / translation','內文／翻譯'):''}{lang==='zh'&&!p.translated?' · 英文原文':''}</small>{terms.length>0&&excerpt(p.body)&&<small className="search-excerpt">{highlight(excerpt(p.body))}</small>}</div><span>-&gt;</span></a>)}</div></main>;
}
type AIState='idle'|'loading'|'thinking'|'ready'|'error';
function LocalAI({lang,onState,onProgress,onStream,onStart,input,setInput,terminalBridge,onTranscriptHost,messages,setMessages}:{messages:TerminalMessage[];setMessages:Dispatch<SetStateAction<TerminalMessage[]>>;lang:Lang;onState:(state:AIState)=>void;onProgress:(value:number)=>void;onStream:(text:string)=>void;onStart:()=>void;input:string;setInput:(value:string)=>void;terminalBridge:MutableRefObject<TerminalAIBridge|null>;onTranscriptHost:(node:HTMLDivElement|null)=>void}){
 return <main className="shell ai-page"><div className="ai-chat"><Chat language={lang} messages={messages} setMessages={setMessages} input={input} setInput={setInput} terminalBridge={terminalBridge} onTranscriptHost={onTranscriptHost} onStateChange={onState} onLoadProgress={onProgress} onGenerationStart={onStart} onGenerationEnd={()=>{}} onStreamDelta={onStream}/></div></main>;
}
function safePreference(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function storePreference(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* preferences optional */}}
let measuredBar:{ratio:number;width:number}|null=null;
/** Width of a classic scrollbar in CSS px (0 for overlay scrollbars and on touch screens). Measured once per zoom level. */
function scrollbarWidth(){
 const ratio=devicePixelRatio;if(measuredBar&&measuredBar.ratio===ratio)return measuredBar.width;
 const probe=document.createElement('div');probe.style.cssText='position:absolute;visibility:hidden;width:100px;height:100px;overflow:scroll;top:-200px';document.body.append(probe);
 const width=probe.offsetWidth-probe.clientWidth;probe.remove();measuredBar={ratio,width:Math.max(0,width)};return measuredBar.width;
}
export default function App(){
 useLayoutEffect(mountBuildAgents,[]);
 const [view,setView]=useState<View>(getView),[lang,setLang]=useState<Lang>(()=>safePreference('eric_language')==='zh'?'zh':'en'),[theme,setTheme]=useState<'light'|'dark'>(()=>safePreference('eric_terminal_theme')==='dark'?'dark':'light');
 const [aiVisited,setAiVisited]=useState(view==='chat');
 const [aiDraft,setAIDraft]=useState(''),[aiHost,setAIHost]=useState<HTMLDivElement|null>(null),[aiMessages,setAIMessages]=useState<TerminalMessage[]>([]);
 const terminalBridge=useRef<TerminalAIBridge|null>(null),footerRef=useRef<HTMLElement>(null);
 const promptFrom=useRef<DOMRect|null>(null),promptAnimation=useRef<Animation|null>(null);
 const routeCancel=useRef<((retain?:boolean)=>void)|null>(null),routeTicket=useRef(0),routeReveal=useRef(false);
 const requestedRestore=useRef<{hash:string;scroll:number}|null>(null);
 const [aiState,setAIState]=useState<AIState>('idle'),[aiProgress,setAIProgress]=useState(0),[aiStream,setAIStream]=useState<BallStream>({glyphs:[],chunks:0,characters:0});
 const beginAI=useCallback(()=>setAIStream({glyphs:[],chunks:0,characters:0}),[]);
 const streamAI=useCallback((text:string)=>setAIStream(old=>{const added=Array.from(text).filter(c=>!/\s/u.test(c));return {chunks:old.chunks+1,characters:old.characters+added.length,glyphs:[...old.glyphs,...added].slice(-GLYPH_LIMIT)};}),[]);
 const [search,setSearch]=useState('');
 // A topic typed in the terminal while an article's cover is open swaps the ball's art in place: the page keeps its words.
 const [coverSwap,setCoverSwap]=useState<{view:string;topic:string}|null>(null),coverTopic=coverSwap&&coverSwap.view===view?coverSwap.topic:null;
 const routeRef=useRef(view),weeklyScroll=useRef(0),homeScroll=useRef(0),restoreScroll=useRef(0);
 const reading=view.startsWith('post:');
 const headerRef=useRef<HTMLElement>(null);
 const [booting,setBooting]=useState(()=>shouldBoot(getView()==='home')),[bootShown,setBootShown]=useState(booting),[bootRun,setBootRun]=useState(0),bootLead=useRef(0);
 useEffect(()=>{
  // reboot: the page fades out under the boot screen, then the sequence runs again in place (no reload, no blank flash).
  const reboot=()=>{
   const root=document.documentElement;
   if(root.dataset.boot||root.dataset.ballSummon)return;
   // A physical scene owns the page: let it finish through its own exit, then boot.
   const after=(event:string,close:string)=>{window.addEventListener(event,()=>setTimeout(reboot,0),{once:true});window.dispatchEvent(new Event(close));};
   if(root.dataset.secretScene){after('portfolio-scene-closed','portfolio-scene-close');return;}
   if(root.dataset.gravity){after('portfolio-gravity-restored','portfolio-gravity-restore');return;}
   // A page turn in flight ends where it is; the ball keeps its pose and eases to the front from there.
   root.dataset.boot='1';routeCancel.current?.(false);routeCancel.current=null;
   bootLead.current=360;setBootRun(n=>n+1);setBootShown(true);
   setTimeout(()=>{if(getView()!=='home')location.hash='#/portfolio';window.scrollTo({top:0,behavior:'instant'});setBooting(true);},340);
  };
  window.addEventListener('portfolio-reboot',reboot);return()=>window.removeEventListener('portfolio-reboot',reboot);
 },[]);
 const [filename]=useState(deviceFilename),[gravity,setGravity]=useState(false);
 // A physical scene owns the page, so the AI conversation behind it is out of sight: the prompt falls back to the local shell until the scene leaves.
 const [scene,setScene]=useState(()=>!!document.documentElement.dataset.secretScene);
 useEffect(()=>{const sync=()=>setScene(!!document.documentElement.dataset.secretScene);const o=new MutationObserver(sync);o.observe(document.documentElement,{attributes:true,attributeFilter:['data-secret-scene']});sync();return()=>o.disconnect();},[]);
 const gravityCleanup=useRef<GravitySession|null>(null),gravityPending=useRef<GravityMode|null>(null);
 useEffect(()=>{let disposed=false,request=0;const reset=()=>{request++;const hadSession=!!gravityCleanup.current;gravityCleanup.current?.dispose();gravityCleanup.current=null;gravityPending.current=null;if(!disposed){setGravity(false);if(hadSession)requestAnimationFrame(()=>window.dispatchEvent(new Event('portfolio-gravity-restored')));}};const enable=(e:Event)=>{const mode=(e as CustomEvent<GravityMode>).detail;if(!['earth','moon','zero','reverse'].includes(mode)||document.documentElement.dataset.secretScene||document.documentElement.dataset.ballSummon)return;if(gravityCleanup.current){gravityCleanup.current.setMode(mode);return;}if(gravityPending.current){gravityPending.current=mode;return;}gravityPending.current=mode;const tiltPermission=requestTiltPermission();const id=++request;const seal=sealBall();void Promise.all([import('./gravity-world.js'),seal.ready]).then(([m])=>{if(disposed||id!==request||!gravityPending.current)return;const next=gravityPending.current;gravityPending.current=null;if(document.documentElement.dataset.secretScene||document.documentElement.dataset.ballSummon||getView()!==routeRef.current)return;gravityCleanup.current=m.startGravity(next,reset,tiltPermission);setGravity(true);window.dispatchEvent(new Event('portfolio-gravity-started'));}).catch(()=>{if(id===request)gravityPending.current=null;}).finally(seal.release);};const restore=()=>{if(gravityCleanup.current)gravityCleanup.current.restore();else reset();};window.addEventListener('portfolio-gravity',enable);window.addEventListener('portfolio-gravity-restore',restore);window.addEventListener('portfolio-gravity-reset',reset);return()=>{disposed=true;reset();window.removeEventListener('portfolio-gravity',enable);window.removeEventListener('portfolio-gravity-restore',restore);window.removeEventListener('portfolio-gravity-reset',reset);};},[]);
 useEffect(()=>{
  const el=headerRef.current;if(!el)return;
  let frame=0,stageWidth=0;
  const update=()=>{frame=0;const root=document.documentElement,height=el.getBoundingClientRect().height+'px';
   syncTerminalViewport();
   // The scene uses layout-viewport geometry, not the transient keyboard viewport.
   if(stageWidth!==innerWidth||!matchMedia('(pointer:coarse)').matches){stageWidth=innerWidth;root.style.setProperty('--stage-viewport-height',innerHeight+'px');}
   // The ball's width never depends on whether a page has a scrollbar: the viewport minus the scrollbar a page may show, whatever the browser's 100vw means.
   const stable=(innerWidth-scrollbarWidth())+'px';if(root.style.getPropertyValue('--stage-viewport-width')!==stable)root.style.setProperty('--stage-viewport-width',stable);if(root.style.getPropertyValue('--site-header-height')!==height)root.style.setProperty('--site-header-height',height);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  update();const observer=new ResizeObserver(schedule);observer.observe(el);window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);};
 },[]);
 useEffect(()=>{
  const previous=history.scrollRestoration;history.scrollRestoration='manual';
  const root=document.documentElement,main=()=>document.querySelector<HTMLElement>('main:not([hidden] main)');
  const go=()=>{
   const from=routeRef.current,to=getView(),ticket=++routeTicket.current;
   const el=main(),animate=!!el&&!document.hidden&&!root.dataset.boot&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   // Browser history or a deep link must not replace the page underneath an
   // owning physical scene. Close that scene through its normal animation.
   if(root.dataset.secretScene){window.dispatchEvent(new Event('portfolio-scene-close'));return;}
   if(root.dataset.gravity){window.dispatchEvent(new Event('portfolio-gravity-restore'));return;}
   if(root.dataset.ballSummon)window.dispatchEvent(new Event('portfolio-scene-cancel'));
   if(gravityPending.current)window.dispatchEvent(new Event('portfolio-gravity-reset'));
   const interrupted=root.dataset.routeTransition,old=routeCancel.current;
   routeCancel.current=null;
   if(from===to){
    if(old&&interrupted==='out'&&animate&&el){old(true);routeCancel.current=assembleRoute(el,'in',()=>{routeCancel.current=null;});}
    else if(old&&interrupted==='out')old();
    else routeCancel.current=old;
    const pending=requestedRestore.current;if(pending&&pending.hash===location.hash){requestedRestore.current=null;window.scrollTo({top:pending.scroll,behavior:'instant'});}
    return;
   }
   old?.(animate);
   // Read the reader's position before the outgoing animation can shrink the page and clamp it.
   const leaveScroll=scrollY;
   const commit=()=>{
    if(ticket!==routeTicket.current||getView()!==to)return;
    // Article text loads in its own chunk at boot. If a visitor is faster, hold the
    // committed route behind the finished "out" frame until it arrives.
    if(viewNeedsPosts(to)&&!postsLoaded()){loadPosts().then(commit);return;}
    if(root.dataset.secretScene||root.dataset.gravity){routeCancel.current?.();routeCancel.current=null;go();return;}
    routeReveal.current=animate;
    if((from==='chat'||to==='chat')&&!root.dataset.gravity){
     promptFrom.current=footerRef.current?.querySelector('.shared-prompt-row')?.getBoundingClientRect()??null;promptAnimation.current?.cancel();promptAnimation.current=null;
     const row=footerRef.current?.querySelector<HTMLElement>('.shared-prompt-row');if(row)delete row.dataset.transitioning;
    }
    if(gravityPending.current||gravityCleanup.current)window.dispatchEvent(new Event('portfolio-gravity-reset'));
    if(from==='weekly')weeklyScroll.current=leaveScroll;if(from==='home')homeScroll.current=leaveScroll;
    const requested=requestedRestore.current;requestedRestore.current=null;
    restoreScroll.current=root.dataset.boot?0:requested&&requested.hash===location.hash?requested.scroll:to==='weekly'&&from.startsWith('post:')?weeklyScroll.current:to==='home'&&from==='chat'?homeScroll.current:0;
    routeRef.current=to;setView(to);
   };
   if(!animate||!el){commit();return;}
   // The ball turns once per page change: forward along the header nav one way, back the other.
   const order=(v:View)=>v==='home'?0:v==='chat'?1:v==='weekly'?2:3;
   routeCancel.current=assembleRoute(el,'out',commit,order(to)>=order(from)?1:-1,Math.min(3,Math.max(1,Math.abs(order(to)-order(from)))));
  };
  const afterScene=()=>{if(getView()!==routeRef.current||requestedRestore.current)go();};
  const restoreVisit=(e:Event)=>{const detail=(e as CustomEvent<{hash:string;scroll:number}>).detail;if(!detail)return;requestedRestore.current=detail;if(location.hash===detail.hash)go();else location.hash=detail.hash;};
  window.addEventListener('hashchange',go);window.addEventListener('portfolio-scene-closed',afterScene);window.addEventListener('portfolio-gravity-restored',afterScene);window.addEventListener('portfolio-route-restore',restoreVisit);
  return()=>{window.removeEventListener('hashchange',go);window.removeEventListener('portfolio-scene-closed',afterScene);window.removeEventListener('portfolio-gravity-restored',afterScene);window.removeEventListener('portfolio-route-restore',restoreVisit);routeTicket.current++;routeCancel.current?.();history.scrollRestoration=previous;};
 },[]);
 useLayoutEffect(()=>{
  document.documentElement.dataset.routeView=view;
  const target=restoreScroll.current;window.scrollTo({top:target,behavior:'instant'});restoreScroll.current=0;
  // The new page can still be shorter than the saved position while it assembles; keep trying until it fits or the visitor scrolls.
  if(target>0){let n=0,stop=false;const off=()=>{stop=true;};addEventListener('wheel',off,{once:true,passive:true});addEventListener('touchstart',off,{once:true,passive:true});addEventListener('keydown',off,{once:true});const tick=()=>{if(stop||++n>120)return;if(Math.abs(scrollY-target)>1&&document.documentElement.scrollHeight-innerHeight>=target)window.scrollTo({top:target,behavior:'instant'});requestAnimationFrame(tick);};requestAnimationFrame(tick);}
  routeCancel.current?.();routeCancel.current=null;
  if(routeReveal.current){routeReveal.current=false;const nextMain=document.querySelector<HTMLElement>('main:not([hidden] main)');if(nextMain)routeCancel.current=assembleRoute(nextMain,'in',()=>{routeCancel.current=null;});}
  const previous=promptFrom.current;promptFrom.current=null;
  const row=footerRef.current?.querySelector<HTMLElement>('.shared-prompt-row');
  if(!previous||!row||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const next=row.getBoundingClientRect(),edge=innerHeight+Math.max(previous.height,next.height)+8;
  // An offscreen footer enters from the real bottom edge, never from a fake copy
  // or a rapid scroll through the entire portfolio. A visible prompt retains its pixel position.
  const a=Math.min(edge,Math.max(-previous.height,previous.top)),z=Math.min(edge,Math.max(-next.height,next.top));
  const dy=a-next.top,finish=z-next.top,dx=previous.left-next.left;
  if(Math.abs(dy-finish)<1&&Math.abs(dx)<1)return;
  const anim=row.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0px,'+finish+'px)'}],{duration:360,easing:'cubic-bezier(.2,.75,.25,1)'});
  promptAnimation.current=anim;row.dataset.transitioning='true';
  anim.finished.catch(()=>{}).finally(()=>{if(promptAnimation.current===anim){promptAnimation.current=null;delete row.dataset.transitioning;}});
 },[view]);
 // The terminal's topic commands (`minerva`, `ouroboros documents`) put their words in the search line and open the weekly list.
 useEffect(()=>setCoverSwap(c=>c&&c.view!==view?null:c),[view]);
 useEffect(()=>{const h=(e:Event)=>{const query=String((e as CustomEvent<string>).detail??'').trim();if(getView().startsWith('post:')&&LISTED_TOPICS.includes(query as never)&&document.querySelector('.topic-line[data-cover]')){setCoverSwap({view:getView(),topic:query});return;}setSearch(query);if(getView()!=='weekly')location.hash='#/weekly';};window.addEventListener('portfolio-topic-search',h);return()=>window.removeEventListener('portfolio-topic-search',h);},[]);
 // What the page is about decides what the ball holds: an article's category and tags, or a topic word typed into the weekly search.
 useEffect(()=>{
  const slug=view.startsWith('post:')?view.slice(5):'',post=slug&&!slug.startsWith('.')?getPost(slug,'en'):undefined;
  setRouteTopic(post?(coverTopic as Topic|null)??topicOfPost(post):view==='weekly'?topicOfSearch(search):null,1);
 },[view,search,coverTopic]);
 useEffect(()=>{const title=view==='post:.dream'?'.dream':view==='post:.history'?'git log':view==='post:.answer'?'0x2A':view.startsWith('post:')?getPost(view.slice(5),lang)?.title:view.startsWith('missing:')?t(lang,'command not found','找不到指令'):view==='chat'?t(lang,'Local AI','本地 AI'):view==='weekly'?t(lang,'Writing','週刊'):null;const visibleTitle=title?title+' | '+filename:filename+' | '+t(lang,'Software engineer / Registered nurse','軟體工程師 / 護理師');document.documentElement.dataset.visibleTitle=visibleTitle;if(!document.hidden)writeTabTitle(visibleTitle);},[view,lang,filename]);
 useEffect(()=>{
  const el=headerRef.current;if(!el||!reading)return;let frame=0;
  const update=()=>{frame=0;const max=document.documentElement.scrollHeight-innerHeight;el.style.setProperty('--reading-progress',String(max>0?Math.max(0,Math.min(1,scrollY/max)):1));};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);const observer=new ResizeObserver(schedule);observer.observe(document.body);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);el.style.removeProperty('--reading-progress');};
 },[reading,view,lang]);
 useEffect(()=>{if(view==='chat')setAiVisited(true);},[view]);
 useLayoutEffect(()=>{
  const footer=footerRef.current;if(!footer||gravity)return;
  const root=document.documentElement;let frame=0;
  const measure=()=>{frame=0;const dock=footer.getBoundingClientRect(),height=dock.height+'px';if(root.style.getPropertyValue('--terminal-footer-height')!==height)root.style.setProperty('--terminal-footer-height',height);const main=document.querySelector('.ai-page');if(main){const h=Math.max(80,dock.top-main.getBoundingClientRect().top)+'px';if(root.style.getPropertyValue('--terminal-chat-height')!==h)root.style.setProperty('--terminal-chat-height',h);}};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};measure();
  const observer=new ResizeObserver(schedule);observer.observe(footer);if(headerRef.current)observer.observe(headerRef.current);const main=document.querySelector('.ai-page');if(main)observer.observe(main);const mount=new MutationObserver(schedule);mount.observe(document.getElementById('root')!,{childList:true,subtree:true});window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);
  return()=>{observer.disconnect();mount.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);if(!root.dataset.gravity)root.style.removeProperty('--terminal-chat-height');};
 },[view,gravity]);
 useLayoutEffect(()=>{playLanguageScramble();return settleLanguageScramble;},[lang]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-Hant':'en';storePreference('eric_language',lang);},[lang]);
 useEffect(()=>{startFavicon();},[]);
 useEffect(()=>{setFaviconLoad(aiState==='loading'?aiProgress:null);},[aiState,aiProgress]);
 useEffect(()=>{applyTheme(theme);storePreference('eric_terminal_theme',theme);},[theme]);
 const isWriting=view==='weekly'||view.startsWith('post:');
 return <><SecretScenes lang={lang} view={view}/><MorseSignal/><HiddenLayer lang={lang} view={view} theme={theme} filename={filename}/><CursorTrace enabled/><header ref={headerRef} className={'site-header'+(reading?' reading-header':'')}><div className="header-inner"><a href="#/portfolio" className="brand" aria-label={t(lang,"Home · top","首頁頂端")} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();window.dispatchEvent(new CustomEvent('portfolio-route-restore',{detail:{hash:'#/portfolio',scroll:0}}));}}>eric<span>{filename.slice(4)}</span></a><nav aria-label={t(lang,'Navigation','導航')}><a href="#/portfolio" aria-label={t(lang,'work','作品')} aria-current={view==='home'?'page':undefined}>{t(lang,'work','作品')}</a><a href="#/chat" aria-label={t(lang,'local AI','本地 AI')} aria-current={view==='chat'?'page':undefined} onClick={e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!gravity)footerRef.current?.querySelector<HTMLInputElement>('.hidden-shell input')?.focus({preventScroll:true});}}>{t(lang,'local AI','本地 AI')}</a><a href="#/weekly" aria-label={t(lang,'writing','週刊')} aria-current={isWriting?'page':undefined}>{t(lang,'writing','週刊')}</a><a href={cv(lang)} aria-label={t(lang,'CV','履歷')} target="_blank" rel="noopener noreferrer">{t(lang,'CV','履歷')} ↗</a></nav><div className="preferences"><button aria-label={(lang==='en'?'繁 ':'EN ')+t(lang,'Switch language','切換語言')} onClick={()=>{suppressBuildAnimation();captureLanguageText();const release=holdReadingAnchor();setLang(l=>l==='en'?'zh':'en');if(release)requestAnimationFrame(release);}}>{lang==='en'?'繁':'EN'}</button><button aria-label={t(lang,'Switch theme','切換主題')} onClick={()=>setTheme(v=>v==='light'?'dark':'light')} title={moonTitle(lang)}><MoonGlyph/></button></div></div></header>
 <PersistentBall lang={lang} view={view} state={aiState} stream={aiStream} loadProgress={aiProgress}/>
 <VisitMemory lang={lang} view={view}/><ProfileBlame lang={lang} view={view}/>
 {bootShown&&<BootScreen key={bootRun} lead={bootLead.current} lang={lang} onHandoff={()=>setBooting(false)} onDone={()=>setBootShown(false)}/>}
 {view==='home'&&!booting&&<Home lang={lang}/>}
 {isWriting&&<Writing lang={lang} view={view} search={search} setSearch={setSearch} coverTopic={coverTopic}/>}
 {view.startsWith('missing:')&&<NotFound lang={lang} path={view.slice(8)}/>}
 {(aiVisited||view==='chat')&&<div hidden={view!=='chat'}><LocalAI lang={lang} messages={aiMessages} setMessages={setAIMessages} input={aiDraft} setInput={setAIDraft} terminalBridge={terminalBridge} onTranscriptHost={setAIHost} onState={setAIState} onProgress={setAIProgress} onStart={beginAI} onStream={streamAI}/></div>}
 <div className="gravity-footer-spacer" aria-hidden="true"/><footer ref={footerRef} data-session={view==='chat'&&!gravity&&!scene?'ai':'local'} className="shell site-footer"><FooterPrompt lang={lang} aiMessages={aiMessages} aiMode={view==='chat'&&!gravity&&!scene} aiDraft={aiDraft} setAIDraft={setAIDraft} aiBridge={terminalBridge} aiBusy={aiState==='thinking'||aiState==='loading'} aiHost={aiHost}/><div className="footer-links"><a href={knowledge.profile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href={knowledge.profile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a href={'mailto:'+knowledge.profile.contact.email} title={zoneNote(lang)}>{t(lang,'Email','電子郵件')} ↗</a></div><FooterDetails lang={lang}/></footer></>;
}
