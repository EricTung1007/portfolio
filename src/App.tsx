import {useEffect,useState,useRef,lazy,Suspense} from 'react';
import {AgentIndex} from './agent-index.js';
import {knowledge} from './data.js';
import {getPosts,getPost} from './posts.js';
import {renderMarkdown} from './markdown.js';
import {EightBall, type BallStream} from './eight-ball.js';
import {GLYPH_LIMIT} from './ball-behavior.js';
import './terminal-portfolio.css';
type Lang='en'|'zh';
type View='home'|'chat'|'weekly'|`post:${string}`;
const Chat=lazy(()=>import('./components/ChatPanel.js').then(m=>({default:m.ChatPanel})));
const t=(l:Lang,en:string,zh:string)=>l==='zh'?zh:en;
const base=import.meta.env.BASE_URL;
const cv=(l:Lang)=>base+(l==='zh'?'CV_zh_TW.pdf':'CV.pdf');
function getView():View{
 const h=location.hash;
 if(h==='#/chat')return 'chat';
 if(h==='#/weekly'||['#/cabinet','#/timeline','#/editorial','#/experiments'].includes(h))return 'weekly';
 if(h.startsWith('#/writing/'))try{return 'post:'+decodeURIComponent(h.slice(10)) as View;}catch{return 'weekly';}
 return 'home';
}
function Home({lang}:{lang:Lang}){
 const k=knowledge;
 const [choice,setChoice]=useState<string|null>(null),[a,setA]=useState(lang==='zh'?'開發':'Build'),[b,setB]=useState(lang==='zh'?'讀書':'Study');
 const [roll,setRoll]=useState(0),[rolling,setRolling]=useState(false);
 function choose(){if(!a.trim()||!b.trim()||rolling)return;setChoice(null);setRolling(true);setRoll(n=>n+1);}
 return <main className="shell home">
  <section className="intro">
   <div className="intro-copy">
    <div className="prompt"><span>~</span> $ whoami</div>
    <div className="name-block"><img src={base+'avatar.png'} alt="Che-Hao (Eric) Tung" className="portrait" decoding="async" fetchPriority="high"/><div><h1>Eric Tung<span className="caret" aria-hidden="true">_</span></h1><p className="role">{t(lang,'Software engineer / Registered nurse','軟體工程師 / 護理師')}</p></div></div>
    <p className="intro-description">{t(lang,'Building local AI and software with a clinical perspective.','以臨床視角開發本地 AI 與軟體。')}</p>
    <div className="hero-links"><a className="primary" href={cv(lang)} target="_blank" rel="noopener noreferrer">{t(lang,'Read CV','查看履歷')} ↗</a><a href="#/chat">{t(lang,'Talk to local AI','與本地 AI 對話')} -&gt;</a><a href="mailto:erictung911007@gmail.com">{t(lang,'Contact','聯絡')} ↗</a></div>
   </div>
   <div className="hero-object">
    <EightBall lang={lang} roll={roll} onRolled={()=>{const random=new Uint32Array(1);crypto.getRandomValues(random);setChoice(random[0]%2?a:b);setRolling(false);}}/>
    <div className="decision-controls">
      <div className="decision-label"><span>./eightball</span><span>{t(lang,'A real project. A tiny demo.','實際專案的迷你展示。')}</span></div>
      <div className="choice-inputs"><label>A <input value={a} disabled={rolling} maxLength={32} onChange={e=>{setA(e.target.value);setChoice(null);}}/></label><label>B <input value={b} disabled={rolling} maxLength={32} onChange={e=>{setB(e.target.value);setChoice(null);}}/></label><button type="button" onClick={choose} disabled={!a.trim()||!b.trim()||rolling}>{rolling?t(lang,'Rolling…','擲球中…'):t(lang,'Roll','擲球')} ↵</button></div>
      <output className="decision-result" aria-live="polite">{choice?'> '+choice:rolling?t(lang,'Rolling…','擲球中…'):t(lang,'Flip the ball and hold still for a classic answer. Roll for A/B.','翻轉八號球並靜置，取得經典答案；擲球可做 A/B 選擇。')}</output>
    </div>
   </div>
   <AgentIndex lang={lang}/>
  </section>
  <section id="projects" tabIndex={-1} className="content-section"><div className="section-heading"><h2><span>$</span> {t(lang,'ls projects','ls projects')}</h2><span>{String(k.projects.length).padStart(2,'0')} {t(lang,'entries','項')}</span></div>
   {k.projects.map((p,i)=><article className="record" key={p.title}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content"><div className="record-meta"><span>{p.year}</span><span>{p.role}</span></div><h3>{p.title}</h3><p>{p.description.join(' ')}</p><div className="record-stack">{p.stack.map(s=><span key={s}>{s}</span>)}</div></div><div className="record-links"><a href={p.link} target="_blank" rel="noopener noreferrer">{p.link.includes('apps.apple.com')?'App Store':'GitHub'} ↗</a>{p.sourceLink&&<a href={p.sourceLink} target="_blank" rel="noopener noreferrer">Source ↗</a>}</div></article>)}
  </section>
  <section className="content-section" id="experience" tabIndex={-1}><div className="section-heading"><h2><span>$</span> cat experience</h2><a href={cv(lang)} target="_blank" rel="noopener noreferrer">{t(lang,'Full CV','完整履歷')} ↗</a></div>{k.experience.map((e,i)=><article className="record experience" key={e.company}><span className="record-number">{String(i+1).padStart(2,'0')}</span><div className="record-content"><div className="record-meta">{e.period}</div><h3>{e.role}</h3><p>{e.company}</p>{e.achievements?.length?<p className="experience-detail">{e.achievements.slice(0,2).join(' ')}</p>:null}</div></article>)}</section>
  <section className="content-section" id="research" tabIndex={-1}><div className="section-heading"><h2><span>$</span> cat research</h2><a href={k.profile.contact.orcid} target="_blank" rel="noopener noreferrer">ORCID ↗</a></div>{k.publications?.map(p=><article className="publication" key={p.title}><div className="record-meta">{p.journal} / {p.year}</div><a href={p.doi} target="_blank" rel="noopener noreferrer">{p.title} ↗</a></article>)}{k.education.map(e=><article className="publication" key={e.institution}><div className="record-meta">{t(lang,'Education','教育背景')}</div><h3>{e.institution} / {e.degree}</h3>{e.details?.map(d=><p key={d}>{d}</p>)}</article>)}</section>
  <section className="content-section"><div className="section-heading"><h2><span>$</span> tail weekly</h2><a href="#/weekly">{t(lang,'All writing','所有文章')} -&gt;</a></div>{getPosts(lang).slice(0,3).map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time>{p.date}</time><span>{p.title}</span><span>-&gt;</span></a>)}</section>
 </main>;
}
function Writing({lang,view}:{lang:Lang;view:View}){
 const [search,setSearch]=useState('');
 if(view.startsWith('post:')){
  const p=getPost(view.slice(5),lang);
  if(!p)return <main className="shell writing"><a href="#/weekly">← {t(lang,'All writing','所有文章')}</a><h1>{t(lang,'Article not found','找不到文章')}</h1></main>;
  return <main className="shell writing reading"><a className="prompt" href="#/weekly">&lt;- cd weekly</a><div className="record-meta">{p.date} / {p.category}</div><h1>{p.title}</h1>{lang==='zh'&&!p.translated&&<p className="muted">英文原文</p>}<div className="article-body" dangerouslySetInnerHTML={{__html:renderMarkdown(p.body)}}/>{p.sources.length>0&&<section className="sources"><h2>{t(lang,'Sources','參考來源')}</h2>{p.sources.map(s=><a key={s} href={s} target="_blank" rel="noopener noreferrer">{s} ↗</a>)}</section>}</main>;
 }
 const posts=getPosts(lang).filter(p=>(p.title+' '+p.category+' '+p.tags.join(' ')).toLowerCase().includes(search.toLowerCase()));
 return <main className="shell writing"><div className="prompt">~ $ ls weekly</div><h1>EricTung's Weekly</h1><p className="muted">{t(lang,'Notes on software, AI, research and everything in between.','軟體、AI、研究與跨領域筆記。')}</p><label className="search-line"><span>grep</span><input placeholder={t(lang,'Search articles','搜尋文章')} value={search} onChange={e=>setSearch(e.target.value)}/><span>{posts.length}</span></label>{posts.map(p=><a className="post-row" href={'#/writing/'+encodeURIComponent(p.slug)} key={p.slug}><time>{p.date}</time><div><span>{p.title}</span><small>{p.category}</small></div><span>-&gt;</span></a>)}</main>;
}
function LocalAI({lang}:{lang:Lang}){
 const [state,setState]=useState<'idle'|'loading'|'thinking'|'ready'|'error'>('idle');
 const [stream,setStream]=useState<BallStream>({glyphs:[],chunks:0,characters:0});
 return <main className="shell ai-page"><div className="ai-instrument"><header className="ai-heading"><div className="prompt">~ $ ./local-ai</div><h1>{t(lang,'Ask Eric’s portfolio.','詢問 Eric 的作品集。')}</h1><p className="muted">{t(lang,'LFM3 · runs in your browser','LFM3 · 於瀏覽器本地執行')}</p></header><EightBall lang={lang} state={state} stream={stream}/></div><div className="ai-chat"><Suspense fallback={<p className="muted">Loading interface...</p>}><Chat language={lang} onStateChange={setState} onGenerationStart={()=>setStream({glyphs:[],chunks:0,characters:0})} onGenerationEnd={()=>{}} onStreamDelta={s=>setStream(old=>{const added=Array.from(s).filter(c=>!/\s/u.test(c));return {chunks:old.chunks+1,characters:old.characters+added.length,glyphs:[...old.glyphs,...added].slice(-GLYPH_LIMIT)};})}/></Suspense></div></main>;
}
export default function App(){
 const [view,setView]=useState<View>(getView),[lang,setLang]=useState<Lang>(()=>localStorage.getItem('eric_language')==='zh'?'zh':'en'),[theme,setTheme]=useState<'light'|'dark'>(()=>localStorage.getItem('eric_terminal_theme')==='dark'?'dark':'light');
 const [aiVisited,setAiVisited]=useState(view==='chat');
 const headerRef=useRef<HTMLElement>(null);
 useEffect(()=>{
  const el=headerRef.current;if(!el)return;
  const update=()=>{document.documentElement.style.setProperty('--site-header-height',el.getBoundingClientRect().height+'px');document.documentElement.style.setProperty('--app-viewport-height',(window.visualViewport?.height??window.innerHeight)+'px');};
  update();const observer=new ResizeObserver(update);observer.observe(el);window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);return()=>{observer.disconnect();window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);};
 },[]);
 useEffect(()=>{const go=()=>{setView(getView());window.scrollTo(0,0);};window.addEventListener('hashchange',go);return()=>window.removeEventListener('hashchange',go);},[]);
 useEffect(()=>{if(view==='chat')setAiVisited(true);},[view]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-Hant':'en';localStorage.setItem('eric_language',lang);},[lang]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('eric_terminal_theme',theme);},[theme]);
 const isWriting=view==='weekly'||view.startsWith('post:');
 return <><header ref={headerRef} className="site-header"><div className="header-inner"><a href="#/portfolio" className="brand">eric<span>@</span>local<span>:~</span></a><nav aria-label={t(lang,'Navigation','導航')}><a href="#/portfolio" aria-current={view==='home'?'page':undefined}>{t(lang,'work','作品')}</a><a href="#/chat" aria-current={view==='chat'?'page':undefined} onPointerEnter={()=>{void import('./components/ChatPanel.js');}}>{t(lang,'local AI','本地 AI')}</a><a href="#/weekly" aria-current={isWriting?'page':undefined}>{t(lang,'writing','週刊')}</a><a href={cv(lang)} target="_blank" rel="noopener noreferrer">CV ↗</a></nav><div className="preferences"><button aria-label={t(lang,'Switch language','切換語言')} onClick={()=>setLang(l=>l==='en'?'zh':'en')}>{lang==='en'?'繁':'EN'}</button><button aria-label={t(lang,'Switch theme','切換主題')} onClick={()=>setTheme(v=>v==='light'?'dark':'light')}>{theme==='light'?'◐':'◑'}</button></div></div></header>
 {view==='home'&&<Home lang={lang}/>}
 {isWriting&&<Writing lang={lang} view={view}/>}
 {(aiVisited||view==='chat')&&<div hidden={view!=='chat'}><LocalAI lang={lang}/></div>}
 {view!=='chat'&&<footer className="shell site-footer"><span>eric@local:~$ <span className="caret">_</span></span><div><a href={knowledge.profile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href={knowledge.profile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a href={'mailto:'+knowledge.profile.contact.email}>Email ↗</a></div></footer>}</>;
}
