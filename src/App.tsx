import {useEffect,useLayoutEffect,useState,useRef,lazy,Suspense} from 'react';
import {SecretScenes,VisitMemory,ProfileBlame} from './secret-scenes.js';
import {discover} from './visitor-memory.js';
import {registerWeeklyRows,registerWeeklyFiles} from './virtual-shell.js';
import {BuildText,suppressBuildAnimation} from './build-text.js';
import {CursorTrace} from './cursor-trace.js';
import {knowledge} from './data.js';
import {localizedKnowledge} from './localization.js';
import {getPosts,getPost} from './posts.js';
import {ArticleBody} from './article-body.js';
import {FooterPrompt,HiddenAnswer} from './hidden-terminal.js';
import {Dream,HistoryArchive,MorseSignal} from './secret-worlds.js';
import {deviceFilename} from './platform-filename.js';
import type {GravityMode,GravitySession} from './gravity-world.js';
import {requestTiltPermission} from './gravity-sensor.js';
import {EightBall, type BallStream} from './eight-ball.js';
import {GLYPH_LIMIT} from './ball-behavior.js';
import {HiddenLayer,FooterDetails,MoonGlyph,moonTitle,PrintSheet,ArticleEnd,NotFound,zoneNote,dateNote,isMagritteDay,SON_SRC,sonAlt} from './hidden-layer.js';
import './terminal-portfolio.css';
type Lang='en'|'zh';
registerWeeklyRows(lang=>getPosts(lang).map(p=>p.date+' | '+p.title).join('\n'));
registerWeeklyFiles(lang=>getPosts(lang));
type View='home'|'chat'|'weekly'|`post:${string}`|`missing:${string}`;
const Chat=lazy(()=>import('./components/ChatPanel.js').then(m=>({default:m.ChatPanel})));
const t=(l:Lang,en:string,zh:string)=>l==='zh'?zh:en;
const base=import.meta.env.BASE_URL;
const cv=(l:Lang)=>base+(l==='zh'?'CV_zh_TW.pdf':'CV.pdf');
function getView():View{
 const h=location.hash;
 if(h==='#/chat')return 'chat';
 if(h==='#/weekly'||['#/cabinet','#/timeline','#/editorial','#/experiments'].includes(h))return 'weekly';
 if(h.startsWith('#/writing/'))try{return 'post:'+decodeURIComponent(h.slice(10)) as View;}catch{return 'weekly';}
 if(h===''||h==='#'||!h.startsWith('#/')||['#/portfolio','#/home','#/work'].includes(h.replace(/\/$/,'')))return 'home';
 return ('missing:'+h.slice(2)) as View;
}
function Home({lang}:{lang:Lang}){
 const k=localizedKnowledge(lang);
 const [son,setSon]=useState(()=>{try{const v=sessionStorage.getItem('eric_son');if(v!==null)return v==='1';}catch{/* ignore */}return isMagritteDay();});
 const [sonCount,setSonCount]=useState(0),[roll,setRoll]=useState(0);
 const touchStart=useRef<{x:number;y:number}|null>(null),lastTap=useRef<{x:number;y:number;at:number}|null>(null),lastTouchToggle=useRef(-Infinity);
 const toggleSon=()=>{discover('portrait');setSon(v=>{const n=!v;try{sessionStorage.setItem('eric_son',n?'1':'0');}catch{/* ignore */}return n;});setSonCount(c=>c+1);};
 const preloaded=useRef(false);
 const preload=()=>{if(preloaded.current)return;preloaded.current=true;new Image().src=SON_SRC;};
 useEffect(()=>{const h=()=>setRoll(r=>r+1);window.addEventListener('portfolio-roll',h);return()=>window.removeEventListener('portfolio-roll',h);},[]);
 return <><main className="shell home">
  <section className="intro">
   <div className="intro-copy">
    <div className="prompt"><span>~</span> $ whoami{lang==='zh'&&' · 關於我'}</div>
    <div className="name-block"><button type="button" className="portrait-wrap" aria-label={son?sonAlt(lang):t(lang,'Portrait of Eric','Eric 肖像')} onDoubleClick={()=>{if(performance.now()-lastTouchToggle.current>600)toggleSon();}} onPointerDown={e=>{if(e.pointerType==='touch'&&e.isPrimary)touchStart.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{touchStart.current=null;lastTap.current=null;}} onPointerUp={e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;const start=touchStart.current;touchStart.current=null;if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12){lastTap.current=null;return;}const now=performance.now(),prev=lastTap.current;if(prev&&now-prev.at<350&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<24){lastTap.current=null;lastTouchToggle.current=now;toggleSon();}else lastTap.current={x:e.clientX,y:e.clientY,at:now};}} onPointerEnter={preload} onFocus={preload} onKeyDown={e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleSon();}}}><img src={base+'portrait.webp'} alt={son?'':'Che-Hao (Eric) Tung'} className="portrait" decoding="async" fetchPriority="high" draggable={false}/>{son&&<img key={sonCount} className="portrait-son" src={SON_SRC} alt={sonAlt(lang)} decoding="async" draggable={false}/>}</button><div><h1><BuildText lang={lang} text={son?'董哲豪':'Eric Tung'} agent="profile" duration={550} replay={sonCount}/><span className="caret" aria-hidden="true">_</span></h1><p className="role"><BuildText lang={lang} text={son?'Le fils de l’homme · ceci n’est pas Eric':t(lang,'Software engineer / Registered nurse','軟體工程師 / 護理師')} agent="care" delay={130} duration={760} replay={sonCount}/></p></div></div>
    <p className="current-role"><BuildText lang={lang} text={k.experience[0].role+' / '+k.experience[0].company} delay={180} duration={650}/></p>
    <p className="intro-description"><BuildText lang={lang} text={t(lang,'Building local AI and software with a clinical perspective.','以臨床視角開發本地 AI 與軟體。')} agent="eng" delay={230} duration={850}/></p>
    <div className="hero-links"><a className="primary" href={cv(lang)} target="_blank" rel="noopener noreferrer">[{t(lang,'Read CV','查看履歷')}] ↗</a><a href="#/chat">./{t(lang,'Local AI','本地 AI')} -&gt;</a><a href="mailto:erictung911007@gmail.com">{t(lang,'Contact','聯絡')} ↗</a></div>
   </div>
   <div className="hero-object">
    <EightBall lang={lang} roll={roll}/>
   </div>
  </section>
  <section id="projects" tabIndex={-1} className="content-section"><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'ls projects','ls 作品')} agent="eng" duration={360}/></h2><span>{String(k.projects.length).padStart(2,'0')} {t(lang,'entries','項')}</span></div>
   {k.projects.map((p,i)=><article className="record" key={p.title}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content" data-provenance={'projects:'+knowledge.projects[i].title}><div className="record-meta"><span>{p.year}</span><span>{p.role}</span></div><h3><BuildText lang={lang} text={p.title} agent="eng" duration={520}/></h3><p><BuildText lang={lang} text={p.description.join(' ')} delay={240} duration={850}/></p><div className="record-stack">{p.stack.map(s=><span key={s}>{s}</span>)}</div></div><div className="record-links"><a href={p.link} target={p.link.startsWith('#/')?undefined:'_blank'} rel="noopener noreferrer">{p.link.startsWith('#/')?t(lang,'Research notes','研究筆記'):p.link.includes('apps.apple.com')?'App Store':'GitHub'} ↗</a>{p.sourceLink&&<a href={p.sourceLink} target="_blank" rel="noopener noreferrer">{t(lang,'Source','原始碼')} ↗</a>}</div></article>)}
  </section>
  <section className="content-section" id="experience" tabIndex={-1}><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'cat experience','cat 工作經歷')} agent="care" duration={360}/></h2><a href={cv(lang)} target="_blank" rel="noopener noreferrer">{t(lang,'Full CV','完整履歷')} ↗</a></div>{k.experience.map((e,i)=><article className="record experience" key={e.company+'|'+e.role+'|'+e.period}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content" data-provenance={'experience:'+knowledge.experience[i].company+'|'+knowledge.experience[i].role}><div className="record-meta">{e.period}</div><h3><BuildText lang={lang} text={e.role} agent="care" duration={520}/></h3><p><BuildText lang={lang} text={e.company} delay={160} duration={590}/></p>{e.achievements?.length?<p className="experience-detail"><BuildText lang={lang} text={e.achievements.slice(0,2).join(' ')} delay={270} duration={850}/></p>:null}</div></article>)}</section>
  <section className="content-section" id="research" tabIndex={-1}><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'cat research','cat 研究與學歷')} agent="research" duration={360}/></h2><a href={k.profile.contact.orcid} target="_blank" rel="noopener noreferrer">ORCID ↗</a></div>{k.publications?.map((p,i)=><article className="publication" key={p.title} data-provenance={'publications:'+knowledge.publications?.[i]?.title}><div className="record-meta">{p.journal} / {p.year}</div><a href={p.doi} target="_blank" rel="noopener noreferrer"><BuildText lang={lang} text={p.title} agent="research" duration={780}/> ↗</a></article>)}{k.education.map((e,i)=><article className="publication" key={e.institution} data-provenance={'education:'+knowledge.education[i].institution}><div className="record-meta">{t(lang,'Education','教育背景')}</div><h3><BuildText lang={lang} text={e.institution+' / '+e.degree} agent="research" duration={550}/></h3>{e.details?.map((d,i)=><p key={d}><BuildText lang={lang} text={d} delay={100+i*60} duration={650}/></p>)}</article>)}</section>
  <section className="content-section"><div className="section-heading"><h2><span>$</span> <BuildText lang={lang} text={t(lang,'tail weekly','tail 週刊')} agent="profile" duration={380}/></h2><a href="#/weekly">{t(lang,'All writing','所有文章')} -&gt;</a></div>{getPosts(lang).slice(0,3).map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time dateTime={p.date} title={dateNote(p.date,p.body,lang)}>{p.date}</time><span><BuildText lang={lang} text={p.title+(lang==='zh'&&!p.translated?'（英文原文）':'')} duration={650}/></span><span>-&gt;</span></a>)}</section>
 </main><PrintSheet lang={lang}/></>;
}
function Writing({lang,view,search,setSearch}:{lang:Lang;view:View;search:string;setSearch:(value:string)=>void}){
 const searchRef=useRef<HTMLInputElement>(null);
 const resultsRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(view!=='weekly')return;const shortcut=(e:KeyboardEvent)=>{if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return;e.preventDefault();searchRef.current?.focus();};window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);},[view]);
 if(view.startsWith('post:')){
  if(view==='post:.answer')return <HiddenAnswer lang={lang}/>;
  if(view==='post:.dream')return <Dream lang={lang}/>;
  if(view==='post:.history')return <HistoryArchive lang={lang}/>;
  const p=getPost(view.slice(5),lang);
  if(!p)return <main className="shell writing"><a href="#/weekly">← {t(lang,'All writing','所有文章')}</a><h1>{t(lang,'Article not found','找不到文章')}</h1></main>;
  return <main className="shell writing reading"><a className="prompt" href="#/weekly">&lt;- {t(lang,'cd weekly','cd 週刊')}</a><div className="record-meta"><time dateTime={p.date} title={dateNote(p.date,p.body,lang)}>{p.date}</time><span>{p.category}</span></div><h1>{p.title}</h1>{lang==='zh'&&!p.translated&&<p className="muted">英文原文</p>}<ArticleBody key={p.slug+':'+lang} body={p.body} lang={lang}/>{p.sources.length>0&&<section className="sources"><h2>{t(lang,'Sources','參考來源')}</h2>{p.sources.map(s=><a key={s} href={s} target="_blank" rel="noopener noreferrer">{s} ↗</a>)}</section>}<ArticleEnd body={p.body} lang={lang}/></main>;
 }
 const terms=search.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
 const other=new Map(getPosts(lang==='zh'?'en':'zh').map(p=>[p.slug,p.title+' '+p.category+' '+p.tags.join(' ')+' '+p.body]));
 const highlight=(value:string)=>{if(!terms.length)return value;const escaped=terms.map(x=>Array.from(x).map(c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join(''));const pattern=new RegExp('('+escaped.join('|')+')','gi');return value.split(pattern).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part);};
 const hiddenMatch=search.trim().toLowerCase()==='0x2a';
 const excerpt=(body:string)=>{if(!terms.length)return '';const lower=body.toLowerCase(),term=terms.find(t=>lower.includes(t));if(!term)return '';const i=lower.indexOf(term);return (i>44?'…':'')+body.slice(Math.max(0,i-44),i+term.length+72).replace(/\s+/g,' ')+(i+term.length+72<body.length?'…':'');};
 const posts=getPosts(lang).filter(p=>{const hay=(p.title+' '+p.category+' '+p.tags.join(' ')+' '+p.body+' '+(other.get(p.slug)??'')).normalize('NFKC').toLowerCase();return terms.every(term=>hay.includes(term));});
 return <main className="shell writing"><h1>{t(lang,"EricTung's Weekly",'Eric 的週刊')}</h1><label className="search-line"><span>{t(lang,'grep','grep 搜尋')}</span><input ref={searchRef} type="search" aria-label={t(lang,'Search articles','搜尋文章')} placeholder={t(lang,'Search articles','搜尋文章')} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'&&search){e.preventDefault();setSearch('');}else if(e.key==='ArrowDown'||e.key==='Enter'){const first=resultsRef.current?.querySelector<HTMLAnchorElement>('a');if(first){e.preventDefault();e.key==='Enter'?first.click():first.focus();}}}}/>{search&&<button type="button" className="search-clear" aria-label={t(lang,'Clear search','清除搜尋')} onClick={()=>{setSearch('');searchRef.current?.focus();}}>×</button>}<span aria-live="polite" className="search-count">{posts.length+(hiddenMatch?1:0)}</span></label>{!posts.length&&!hiddenMatch&&<p className="search-empty">{t(lang,'No matching articles. Try another keyword.','沒有符合的文章，請試試其他關鍵字。')}</p>}<div ref={resultsRef} onKeyDown={e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const links=Array.from(resultsRef.current?.querySelectorAll('a')??[]);const i=links.indexOf(document.activeElement as HTMLAnchorElement);if(i<0)return;e.preventDefault();const next=i+(e.key==='ArrowDown'?1:-1);if(next<0)searchRef.current?.focus();else links[Math.min(next,links.length-1)]?.focus();}}>{hiddenMatch&&<a className="post-row hidden-result" href="#/writing/.answer"><time>0x2A</time><div><span>.answer</span><small>101010</small></div><span>-&gt;</span></a>}{posts.map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time dateTime={p.date} title={dateNote(p.date,p.body,lang)}>{p.date}</time><div><span>{highlight(p.title)}</span><small>{highlight(p.category)}{terms.length&&terms.some(term=>!(p.title+' '+p.category+' '+p.tags.join(' ')).normalize('NFKC').toLowerCase().includes(term))?' · '+t(lang,'text / translation','內文／翻譯'):''}{lang==='zh'&&!p.translated?' · 英文原文':''}</small>{terms.length>0&&excerpt(p.body)&&<small className="search-excerpt">{highlight(excerpt(p.body))}</small>}</div><span>-&gt;</span></a>)}</div></main>;
}
function LocalAI({lang}:{lang:Lang}){
 const [state,setState]=useState<'idle'|'loading'|'thinking'|'ready'|'error'>('idle');
 const [loadProgress,setLoadProgress]=useState(0);
 const [stream,setStream]=useState<BallStream>({glyphs:[],chunks:0,characters:0});
 return <main className="shell ai-page"><div className="ai-instrument"><header className="ai-heading"><h1>{t(lang,'Local AI','本地 AI')}</h1></header><EightBall lang={lang} state={state} stream={stream} loadProgress={loadProgress}/></div><div className="ai-chat"><Suspense fallback={<p className="muted">{t(lang,'Loading interface…','正在載入介面…')}</p>}><Chat language={lang} onStateChange={setState} onLoadProgress={setLoadProgress} onGenerationStart={()=>setStream({glyphs:[],chunks:0,characters:0})} onGenerationEnd={()=>{}} onStreamDelta={s=>setStream(old=>{const added=Array.from(s).filter(c=>!/\s/u.test(c));return {chunks:old.chunks+1,characters:old.characters+added.length,glyphs:[...old.glyphs,...added].slice(-GLYPH_LIMIT)};})}/></Suspense></div></main>;
}
function safePreference(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function storePreference(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* preferences optional */}}
export default function App(){
 const [view,setView]=useState<View>(getView),[lang,setLang]=useState<Lang>(()=>safePreference('eric_language')==='zh'?'zh':'en'),[theme,setTheme]=useState<'light'|'dark'>(()=>safePreference('eric_terminal_theme')==='dark'?'dark':'light');
 const [aiVisited,setAiVisited]=useState(view==='chat');
 const [search,setSearch]=useState('');
 const routeRef=useRef(view),weeklyScroll=useRef(0),restoreScroll=useRef(0);
 const reading=view.startsWith('post:');
 const headerRef=useRef<HTMLElement>(null);
 const [filename]=useState(deviceFilename),[gravity,setGravity]=useState(false);
 const gravityCleanup=useRef<GravitySession|null>(null),gravityPending=useRef<GravityMode|null>(null);
 useEffect(()=>{let disposed=false,request=0;const reset=()=>{request++;gravityCleanup.current?.dispose();gravityCleanup.current=null;gravityPending.current=null;if(!disposed)setGravity(false);};const enable=(e:Event)=>{const mode=(e as CustomEvent<GravityMode>).detail;if(!['earth','moon','zero','reverse'].includes(mode)||document.documentElement.dataset.secretScene)return;if(gravityCleanup.current){gravityCleanup.current.setMode(mode);return;}if(gravityPending.current){gravityPending.current=mode;return;}gravityPending.current=mode;const tiltPermission=requestTiltPermission();const id=++request;void import('./gravity-world.js').then(m=>{if(disposed||id!==request||!gravityPending.current)return;const next=gravityPending.current;gravityPending.current=null;gravityCleanup.current=m.startGravity(next,reset,tiltPermission);setGravity(true);}).catch(()=>{if(id===request)gravityPending.current=null;});};window.addEventListener('portfolio-gravity',enable);window.addEventListener('portfolio-gravity-reset',reset);return()=>{disposed=true;reset();window.removeEventListener('portfolio-gravity',enable);window.removeEventListener('portfolio-gravity-reset',reset);};},[]);
 useEffect(()=>{
  const el=headerRef.current;if(!el)return;
  const update=()=>{document.documentElement.style.setProperty('--site-header-height',el.getBoundingClientRect().height+'px');document.documentElement.style.setProperty('--app-viewport-height',(window.visualViewport?.height??window.innerHeight)+'px');};
  update();const observer=new ResizeObserver(update);observer.observe(el);window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);return()=>{observer.disconnect();window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);};
 },[]);
 useEffect(()=>{
  const previous=history.scrollRestoration;history.scrollRestoration='manual';
  const go=()=>{const from=routeRef.current,to=getView();if(from===to)return;if(from==='weekly')weeklyScroll.current=scrollY;restoreScroll.current=to==='weekly'&&from.startsWith('post:')?weeklyScroll.current:0;routeRef.current=to;setView(to);};
  window.addEventListener('hashchange',go);return()=>{window.removeEventListener('hashchange',go);history.scrollRestoration=previous;};
 },[]);
 useLayoutEffect(()=>{window.scrollTo({top:restoreScroll.current,behavior:'instant'});restoreScroll.current=0;},[view]);
 useEffect(()=>{const title=view==='post:.dream'?'.dream':view==='post:.history'?'git log':view==='post:.answer'?'0x2A':view.startsWith('post:')?getPost(view.slice(5),lang)?.title:view.startsWith('missing:')?t(lang,'command not found','找不到指令'):view==='chat'?t(lang,'Local AI','本地 AI'):view==='weekly'?t(lang,'Writing','週刊'):null;const visibleTitle=title?title+' | '+filename:filename+' | '+t(lang,'Software engineer / Registered nurse','軟體工程師 / 護理師');document.documentElement.dataset.visibleTitle=visibleTitle;if(!document.hidden)document.title=visibleTitle;},[view,lang,filename]);
 useEffect(()=>{
  const el=headerRef.current;if(!el||!reading)return;let frame=0;
  const update=()=>{frame=0;const max=document.documentElement.scrollHeight-innerHeight;el.style.setProperty('--reading-progress',String(max>0?Math.max(0,Math.min(1,scrollY/max)):1));};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);const observer=new ResizeObserver(schedule);observer.observe(document.body);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);el.style.removeProperty('--reading-progress');};
 },[reading,view,lang]);
 useEffect(()=>{if(view==='chat')setAiVisited(true);},[view]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-Hant':'en';storePreference('eric_language',lang);},[lang]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;storePreference('eric_terminal_theme',theme);document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());},[theme]);
 const isWriting=view==='weekly'||view.startsWith('post:');
 return <><SecretScenes lang={lang} view={view}/><MorseSignal/><HiddenLayer lang={lang} view={view} theme={theme} filename={filename}/><CursorTrace enabled/><header ref={headerRef} className={'site-header'+(view==='chat'?' ai-header':'')+(reading?' reading-header':'')}><div className="header-inner"><a href="#/portfolio" className="brand" aria-label={gravity?t(lang,"Reset gravity","復原重力"):undefined} onClick={e=>{if(gravity){e.preventDefault();window.dispatchEvent(new Event("portfolio-gravity-reset"));}}}>eric<span>{filename.slice(4)}</span></a><nav aria-label={t(lang,'Navigation','導航')}><a href="#/portfolio" aria-label={t(lang,'work','作品')} aria-current={view==='home'?'page':undefined}>{t(lang,'work','作品')}</a><a href="#/chat" aria-label={t(lang,'local AI','本地 AI')} aria-current={view==='chat'?'page':undefined} onPointerEnter={()=>{void import('./components/ChatPanel.js');}}>{t(lang,'local AI','本地 AI')}</a><a href="#/weekly" aria-label={t(lang,'writing','週刊')} aria-current={isWriting?'page':undefined}>{t(lang,'writing','週刊')}</a><a href={cv(lang)} aria-label={t(lang,'CV','履歷')} target="_blank" rel="noopener noreferrer">{t(lang,'CV','履歷')} ↗</a></nav><div className="preferences"><button aria-label={(lang==='en'?'繁 ':'EN ')+t(lang,'Switch language','切換語言')} onClick={()=>{suppressBuildAnimation();const blocks=Array.from(document.querySelectorAll<HTMLElement>('.article-body :is(h2,h3,p,pre,table,li)'));const i=blocks.findIndex(b=>b.getBoundingClientRect().bottom>100),offset=i>=0?blocks[i].getBoundingClientRect().top:0;setLang(l=>l==='en'?'zh':'en');if(i>=0)requestAnimationFrame(()=>{const next=document.querySelectorAll<HTMLElement>('.article-body :is(h2,h3,p,pre,table,li)')[i];if(next)window.scrollTo({top:scrollY+next.getBoundingClientRect().top-offset,behavior:'instant'});});}}>{lang==='en'?'繁':'EN'}</button><button aria-label={t(lang,'Switch theme','切換主題')} onClick={()=>setTheme(v=>v==='light'?'dark':'light')} title={moonTitle(lang)}><MoonGlyph/></button></div></div></header>
 <VisitMemory lang={lang} view={view}/><ProfileBlame lang={lang} view={view}/>
 {view==='home'&&<Home lang={lang}/>}
 {isWriting&&<Writing lang={lang} view={view} search={search} setSearch={setSearch}/>}
 {view.startsWith('missing:')&&<NotFound lang={lang} path={view.slice(8)}/>}
 {(aiVisited||view==='chat')&&<div hidden={view!=='chat'}><LocalAI lang={lang}/></div>}
 {view!=='chat'&&<footer className="shell site-footer"><FooterPrompt lang={lang}/><div><a href={knowledge.profile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href={knowledge.profile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a href={'mailto:'+knowledge.profile.contact.email} title={zoneNote(lang)}>{t(lang,'Email','電子郵件')} ↗</a></div><FooterDetails lang={lang}/></footer>}</>;
}
