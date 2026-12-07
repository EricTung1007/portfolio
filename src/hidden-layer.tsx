import {useEffect,useRef,useState,type ReactNode,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {discover} from './visitor-memory.js';
import {mul,type Q} from './ball-geometry.js';
import {SCROLL_REVOLUTION} from './ball-scroll.js';
import {tabTitle,writeTabTitle} from './tab-title.js';
import {BuildText} from './build-text.js';
import {localizedKnowledge} from './localization.js';
import {
 moonPhase,moonPath,MOON_NAMES,suggestRoute,fnv1a,isMagritteDay as magritteDay,
 zoneText,dateNote as dateNoteFor,dateNoteMinutes,type Lang,
} from './hidden-helpers.js';
import './hidden-layer.css';

const t=(l:Lang,en:string,zh:string)=>l==='zh'?zh:en;
const localDate=(d:Date)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const base=import.meta.env.BASE_URL;

export const isMagritteDay=()=>magritteDay(new Date());
export const zoneNote=(lang:Lang)=>zoneText(-new Date().getTimezoneOffset(),lang);
export const dateNote=(date:string,body:string,lang:Lang)=>dateNoteFor(date,body,lang);
export const minutesNote=(date:string,minutes:number,lang:Lang)=>dateNoteMinutes(date,minutes,lang);
export const SON_SRC=base+'portrait-son.webp';
export const sonAlt=(lang:Lang)=>t(lang,
 'Eric’s drawing of himself in a graduation gown, an eight ball covering his face, after Magritte’s The Son of Man',
 'Eric 畫的自己：穿著畢業袍，臉被一顆八號球遮住，致敬馬格利特的《人之子》');

/* 6. Moon-phase theme button. The phase is computed from today's date. */
export const moonTitle=(lang:Lang)=>{
 const m=moonPhase(new Date());
 return t(lang,'Switch theme · ','切換主題 · ')+MOON_NAMES[lang][m.index]+' '+Math.round(m.illumination*100)+'%';
};
export function MoonGlyph(){
 useEffect(()=>{const el=document.querySelector('.moon-glyph')?.closest('button');if(!el)return;const h=()=>discover('moon');el.addEventListener('pointerenter',h);el.addEventListener('focus',h);el.addEventListener('click',h);return()=>{el.removeEventListener('pointerenter',h);el.removeEventListener('focus',h);el.removeEventListener('click',h);};},[]);
 const m=moonPhase(new Date()),p=moonPath(m.fraction);
 return <svg className="moon-glyph" width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
  {p.d&&<path d={p.d} fill="currentColor" transform={p.flip?'translate(16 0) scale(-1 1)':undefined}/>}
 </svg>;
}

/* SBAR facts come from the same record as the rest of the site. */
export function sbarFacts(lang:Lang){
 const k=localizedKnowledge(lang),now=k.experience[0],pub=k.publications?.[0],edu=k.education[0];
 return {
  s:[k.profile.name+' — '+t(lang,'software engineer and registered nurse.','軟體工程師與護理師。'),t(lang,'Now: ','現職：')+now.role+' / '+now.company+' ('+now.period+')'],
  b:[edu.institution+' / '+edu.degree,...k.experience.slice(1,4).map(e=>e.period+'  '+e.role+' / '+e.company)],
  a:[...k.projects.map(p=>p.title+' — '+p.stack.slice(0,4).join(', ')),...(pub?[pub.title+' ('+pub.journal+', '+pub.year+')']:[])],
  r:[t(lang,'Read the CV, try the local AI, or write: ','閱讀履歷、試用本地 AI，或來信：')+k.profile.contact.email],
 };
}
const SBAR_LABEL={en:['S  Situation','B  Background','A  Assessment','R  Recommendation'],zh:['S  情境','B  背景','A  評估','R  建議']};

/* 4. Print sheet: the home page prints as a one-page handover sheet. */
export function PrintSheet({lang}:{lang:Lang}){
 const [printed,setPrinted]=useState(()=>new Date());
 useEffect(()=>{const h=()=>{discover('print');setPrinted(new Date());};window.addEventListener('beforeprint',h);return()=>window.removeEventListener('beforeprint',h);},[]);
 const f=sbarFacts(lang),sections=[f.s,f.b,f.a,f.r];
 return <section className="print-sheet" aria-hidden="true">
  <header><strong>{t(lang,'HANDOVER SHEET','交班單')}</strong><span>{localDate(printed)}</span></header>
  {sections.map((lines,i)=><div className="print-row" key={i}><h2>{SBAR_LABEL[lang][i]}</h2><div>{lines.map((l,j)=><p key={j}>{l}</p>)}</div></div>)}
  <footer>CV.pdf · {location.origin+location.pathname}#/chat</footer>
 </section>;
}

/* 11. End of an article: a checksum of its source text. */
export function ArticleEnd({body,lang}:{body:string;lang:Lang}){
 const [copied,setCopied]=useState(false),[copyFailed,setCopyFailed]=useState(false);const copyTimer=useRef(0),end=useRef<HTMLParagraphElement>(null);useEffect(()=>{setCopied(false);setCopyFailed(false);return()=>clearTimeout(copyTimer.current);},[body]);useEffect(()=>{if(!end.current)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){discover('eof');observer.disconnect();}},{threshold:.8});observer.observe(end.current);return()=>observer.disconnect();},[]);
 return <p ref={end} className="article-end" title={t(lang,'FNV-1a of this article’s source text','本文原始文字的 FNV-1a 校驗碼')}>
  <span aria-hidden="true">∎ EOF · fnv1a {fnv1a(body)} · {body.split('\n').length} {t(lang,'lines','行')}</span>
  <span className="sr-only">{t(lang,'End of article.','文章結束。')}</span><button className="checksum-copy" type="button" onClick={async()=>{clearTimeout(copyTimer.current);try{await navigator.clipboard.writeText(fnv1a(body));setCopied(true);setCopyFailed(false);}catch{setCopied(false);setCopyFailed(true);}copyTimer.current=window.setTimeout(()=>{setCopied(false);setCopyFailed(false);},1800);}}>{copied?t(lang,'[copied]','[已複製]'):copyFailed?t(lang,'[copy failed]','[複製失敗]'):t(lang,'[copy checksum]','[複製校驗碼]')}</button>
 </p>;
}

/* 9. Not found. */
const ROUTES=[
 {name:'work',href:'#/portfolio'},{name:'portfolio',href:'#/portfolio'},{name:'chat',href:'#/chat'},{name:'ai',href:'#/chat'},
 {name:'weekly',href:'#/weekly'},{name:'writing',href:'#/weekly'},
];
export function NotFound({lang,path}:{lang:Lang;path:string}){
 const guess=suggestRoute(path.split('/')[0],ROUTES);
 return <main className="shell writing not-found">
  <p className="prompt">~ $ cd {path||'?'}</p>
  <h1>{t(lang,'No such file or directory','沒有這個檔案或目錄')}</h1>
  <p className="muted">bash: cd: {path}: {t(lang,'command not found','找不到')}</p>
  {guess&&<p>{t(lang,'did you mean ','你是不是想找 ')}<a href={guess.href}>./{guess.name}</a>?</p>}
  <p><a href="#/portfolio">{t(lang,'work','作品')}</a> · <a href="#/chat">{t(lang,'local AI','本地 AI')}</a> · <a href="#/weekly">{t(lang,'writing','週刊')}</a></p>
 </main>;
}

/* 2, 10, 7. Footer details: night line, calendar lines, build info. */
export function FooterDetails({lang}:{lang:Lang}){
 const [open,setOpen]=useState(false),[info,setInfo]=useState('');const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const id=window.setInterval(()=>setNow(new Date()),60000);const wake=()=>setNow(new Date());document.addEventListener('visibilitychange',wake);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',wake);};},[]);
 const toggle=()=>{
  if(document.documentElement.dataset.gravity){window.addEventListener('portfolio-gravity-restored',toggle,{once:true});window.dispatchEvent(new Event('portfolio-gravity-restore'));return;}
  if(!open){discover('build');
   const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
   const res=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
   const bytes=res.reduce((s,r)=>s+r.transferSize,0)+(nav?.transferSize??0),decoded=res.reduce((s,r)=>s+r.decodedBodySize,0)+(nav?.decodedBodySize??0);
   const m=moonPhase(now);
   setInfo([
    'commit  '+__BUILD_COMMIT__,
    'built   '+__BUILD_TIME__,
    'page    '+(res.length+1)+' '+t(lang,'requests','個請求')+' · '+(bytes/1024).toFixed(0)+' kB transfer · '+(decoded/1024).toFixed(0)+' kB decoded'+(nav?' · '+Math.round(nav.loadEventEnd||nav.domContentLoadedEventEnd)+' ms':''),
    'moon    '+Math.round(m.illumination*100)+'% '+MOON_NAMES[lang][m.index],
   ].join('\n'));
  }
  setOpen(o=>!o);
 };
 return <div className="footer-details">
  <span className="footer-credit"><button type="button" className="build-toggle" aria-expanded={open} onClick={toggle}>© {now.getFullYear()} Eric Tung</button><span aria-hidden="true">·</span>{/^[0-9a-f]{7,40}$/i.test(__BUILD_COMMIT__)?<a className="footer-commit" href={'https://github.com/EricTung1007/portfolio/commit/'+__BUILD_COMMIT__} target="_blank" rel="noopener noreferrer" aria-label={t(lang,'View build commit ','檢視建置版本 ')+__BUILD_COMMIT__}>{__BUILD_COMMIT__.slice(0,7)}</a>:<span className="footer-commit">{__BUILD_COMMIT__}</span>}</span>
  {open&&<pre className="build-info" role="status">{info}</pre>}
 </div>;
}

/* Shared dialog for help and SBAR. */
function Dialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const box=useRef<HTMLDivElement>(null),close=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const before=document.activeElement as HTMLElement|null;close.current?.focus();
  return()=>{if(before?.isConnected&&!before.closest('[hidden],[inert]')&&before.getClientRects().length)before.focus({preventScroll:true});};
 },[]);
 const keys=(e:ReactKeyboardEvent)=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();return;}
  if(e.key!=='Tab')return;
  const nodes=box.current?.querySelectorAll<HTMLElement>('button,a[href]');if(!nodes?.length)return;
  const first=nodes[0],last=nodes[nodes.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 };
 return <div className="hl-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
  <div ref={box} className="hl-dialog" role="dialog" aria-modal="true" aria-label={title} onKeyDown={keys}>
   <div className="hl-dialog-head"><span>{title}</span><button ref={close} type="button" onClick={onClose} aria-label="Close">[x]</button></div>
   {children}
  </div>
 </div>;
}

type Toast={text:string;action?:{label:string;run:()=>void}};
const typing=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable="true"]');

export function HiddenLayer({lang,view,theme,filename}:{lang:Lang;view:string;theme:'light'|'dark';filename:string}){
 const [help,setHelp]=useState(false),[sbar,setSbar]=useState(false),[toast,setToast]=useState<Toast|null>(null);
 const live=useRef({lang,view,filename});live.current={lang,view,filename};
 const toastTimer=useRef(0);
 const show=(next:Toast,ms=5200)=>{setToast(next);clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(()=>setToast(null),ms);};

 /* 5. Tab title while the tab is hidden. The title is only typed while someone can see it:
  hiding settles it at once and sets the line; coming back writes the real title again. */
 useEffect(()=>{
  const title=tabTitle();
  const change=()=>{
   if(document.hidden){discover('tab');title.set(t(live.current.lang,'ceci n’est pas un portfolio','這不是一個作品集'));}
   else{const visible=document.documentElement.dataset.visibleTitle;if(visible)writeTabTitle(visible);}
  };
  document.addEventListener('visibilitychange',change);
  return()=>{document.removeEventListener('visibilitychange',change);title.settle();};
 },[]);

 /* 1, 8, 14, 15, 17. Keyboard and pointer details. */
 useEffect(()=>{
  let buffer='',bufferAt=0,gAt=0,hoverBall:HTMLCanvasElement|null=null,probe:{stop:()=>void;sticky:boolean}|null=null,clicks=0,clickAt=0;
  // Holding d is momentary. The `instrument` command stays on until Esc or the same command again.
  const stopProbe=(keepSticky=false)=>{if(keepSticky&&probe?.sticky)return;probe?.stop();probe=null;};
  // The instrument reads the real mounted ball, wherever it is: in the empty window, or behind the text.
  // It draws what it measures (the ring is the ball, the arrow is where the face is moving) beside the numbers.
  const startProbe=(first:HTMLCanvasElement,sticky=false)=>{discover('instrument');
   stopProbe();
   const out=document.createElement('div');out.className='ball-readout';out.setAttribute('aria-hidden','true');document.body.appendChild(out);
   const gauge=document.createElementNS('http://www.w3.org/2000/svg','svg');gauge.setAttribute('class','ball-probe');gauge.setAttribute('aria-hidden','true');
   gauge.innerHTML='<circle class="probe-ring"/><path class="probe-cross"/><path class="probe-arrow"/>';document.body.appendChild(gauge);
   const ring=gauge.querySelector('.probe-ring')!,cross=gauge.querySelector('.probe-cross')!,arrow=gauge.querySelector('.probe-arrow')!;
   requestAnimationFrame(()=>{gauge.classList.add('on');out.classList.add('on');});
   let frame=0,prev:Q|null=null,prevKey='',prevAt=0,w:[number,number,number]=[0,0,0];
   const tick=(now:number)=>{
    const canvas=sticky?document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas'):first,flags=document.documentElement.dataset;
    if(!canvas||!canvas.isConnected||flags.gravity||flags.secretScene||(!sticky&&(document.hidden||canvas.closest('[hidden],.persistent-ball[data-background=true]')))){stopProbe();return;}
    frame=requestAnimationFrame(tick);
    if(document.hidden||!canvas.getClientRects().length||canvas.closest('[hidden]')){out.style.visibility=gauge.style.visibility='hidden';prev=null;prevKey='';return;}
    out.style.visibility=gauge.style.visibility='';
    const qs=canvas.dataset.q||'0,0,0,1',q=qs.split(',').map(Number) as Q,theta=2*Math.acos(Math.min(1,Math.abs(q[3])))*180/Math.PI;
    // Angular velocity of the real quaternion, as a vector (rad/s). It is only recomputed when the ball has actually repainted.
    if(qs!==prevKey){
     if(prev&&now>prevAt){const d=mul(q,[-prev[0],-prev[1],-prev[2],prev[3]]),sign=d[3]<0?-1:1,s=Math.hypot(d[0],d[1],d[2]),angle=2*Math.acos(Math.min(1,Math.abs(d[3]))),dt=(now-prevAt)/1000;
      const raw=s>1e-9?[d[0]/s*sign*angle/dt,d[1]/s*sign*angle/dt,d[2]/s*sign*angle/dt]:[0,0,0];w=[0,1,2].map(i=>w[i]*.5+raw[i]*.5) as [number,number,number];}
     prev=q;prevKey=qs;prevAt=now;
    }else if(now-prevAt>140)w=w.map(v=>v*.7) as [number,number,number];
    const omega=Math.hypot(...w),speed=omega<.005?0:omega;
    const r=canvas.getBoundingClientRect(),R=(Number(canvas.dataset.ballDiameter)||Math.min(r.width,r.height))/2,cx=r.left+(Number(canvas.dataset.ballCenterX)||r.width/2),cy=r.top+(Number(canvas.dataset.ballCenterY)||r.height/2);
    ring.setAttribute('cx',String(cx));ring.setAttribute('cy',String(cy));ring.setAttribute('r',String(R));
    cross.setAttribute('d','M'+(cx-7)+' '+cy+'H'+(cx+7)+'M'+cx+' '+(cy-7)+'V'+(cy+7));
    // The face is moving at (w_y, -w_x) in screen units: the arrow shows the direction the surface under the eye is going.
    const vx=w[1],vy=-w[0],vm=Math.hypot(vx,vy);
    if(vm<.03)arrow.setAttribute('d','');
    else{const len=R*.95*(1-Math.exp(-vm/2.5)),ux=vx/vm,uy=vy/vm,ex=cx+ux*len,ey=cy+uy*len,h=Math.min(12,len*.4);
     arrow.setAttribute('d','M'+cx+' '+cy+'L'+ex+' '+ey+'M'+(ex-ux*h-uy*h*.5)+' '+(ey-uy*h+ux*h*.5)+'L'+ex+' '+ey+'L'+(ex-ux*h+uy*h*.5)+' '+(ey-uy*h-ux*h*.5));}
    const dist=Number((canvas.closest('.persistent-ball') as HTMLElement|null)?.dataset.scrollDistance),dial=Number.isFinite(dist)?'dial '+(dist>=0?'+':'')+(dist/SCROLL_REVOLUTION).toFixed(3)+' rev · ':'';
    out.textContent=t(live.current.lang,'INSTRUMENT · read from the ball, live','儀表 · 即時取自這顆球')+'\nθ '+theta.toFixed(1)+'°  ω '+speed.toFixed(3)+' rad/s\nq '+q.map(v=>v.toFixed(3)).join(' ')+'\nspin '+Number(canvas.dataset.spinSpeed??0).toFixed(3)+' · axial '+Number(canvas.dataset.axialSpin??0).toFixed(3)+'\n'+dial+'glow '+(canvas.dataset.contactGlow||'0')+' · frames '+(canvas.dataset.paintCount||'0');
    out.style.left=Math.max(8,Math.min(innerWidth-out.offsetWidth-8,cx-R*.95))+'px';out.style.top=Math.max(8,Math.min(innerHeight-out.offsetHeight-8,cy+R*.8))+'px';
   };
   frame=requestAnimationFrame(tick);
   probe={sticky,stop:()=>{cancelAnimationFrame(frame);out.remove();gauge.remove();}};
  };
  const keydown=(e:KeyboardEvent)=>{
   if(document.querySelector('.hl-dialog')||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||typing(e.target)||document.documentElement.dataset.gravity)return;
   // A scene owns every other key; ':' still reaches the terminal, which stays live on top of it.
   if(document.documentElement.dataset.secretScene){if(e.key===':'&&!e.repeat){e.preventDefault();dispatchEvent(new Event('portfolio-shell-open'));}return;}
   const now=performance.now(),k=e.key;
   if(k==='d'&&hoverBall&&!e.repeat&&!probe){startProbe(hoverBall);return;}
   if(e.repeat)return;
   if(k.length===1){buffer=(now-bufferAt>1600?'':buffer)+k.toLowerCase();bufferAt=now;buffer=buffer.slice(-4);if(buffer==='sbar'){buffer='';discover('handover');setSbar(true);return;}}
   if(k==='?'){discover('keys');e.preventDefault();setHelp(h=>!h);return;}
   if(gAt&&now-gAt<900){const go=({w:'#/weekly',h:'#/portfolio',a:'#/chat'} as Record<string,string|undefined>)[k];gAt=0;if(go){e.preventDefault();location.hash=go;return;}}
   if(k==='g'){gAt=now;return;}
   if(k===':'&&live.current.view!=='chat'){e.preventDefault();dispatchEvent(new Event('portfolio-shell-open'));return;}
   if(k==='8'&&live.current.view==='home'&&document.querySelector('.persistent-ball[data-background=false]')){discover('roll');dispatchEvent(new Event('portfolio-roll'));return;}
   if(k==='j'||k==='k'){
    const items=Array.from(document.querySelectorAll<HTMLElement>('.record,.post-row,.publication'));if(!items.length)return;
    const down=k==='j',target=down?items.find(el=>el.getBoundingClientRect().top>96):[...items].reverse().find(el=>el.getBoundingClientRect().top<-4);
    if(!target)return;e.preventDefault();target.tabIndex=-1;target.focus({preventScroll:true});
    scrollTo({top:scrollY+target.getBoundingClientRect().top-88,behavior:reduced()?'auto':'smooth'});
   }
  };
  const openSbar=()=>{discover('handover');setSbar(true);};
  const openInstrument=()=>{
   if(probe){stopProbe();show({text:t(live.current.lang,'instrument off','儀表已關閉')},2200);return;}
   const c=document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas');if(!c||!c.getClientRects().length)return;
   // A ball that is in the empty window is brought to the middle; one behind the text is read where it is.
   if(!c.closest('.persistent-ball[data-background=true]'))c.scrollIntoView({block:'center',behavior:'instant'});
   startProbe(c,true);
   show({text:t(live.current.lang,'instrument on · turn the ball, or scroll, and read it','儀表開啟 · 轉動球或捲動頁面，讀取它'),action:{label:t(live.current.lang,'[esc] close','[esc] 關閉'),run:()=>stopProbe()}},7000);
  };
  addEventListener('portfolio-sbar',openSbar);addEventListener('portfolio-instrument',openInstrument);
  const keyup=(e:KeyboardEvent)=>{if(e.key==='Escape')stopProbe();else if(e.key==='d')stopProbe(true);};
  const over=(e:Event)=>{const c=(e.target as Element|null)?.closest?.('canvas.ball-canvas');if(c)hoverBall=c as HTMLCanvasElement;};
  const out=(e:Event)=>{const c=(e.target as Element|null)?.closest?.('canvas.ball-canvas');if(c&&c===hoverBall){hoverBall=null;stopProbe(true);}};
  const click=(e:MouseEvent)=>{
   if(!(e.target as Element|null)?.closest?.('.brand'))return;
   const now=performance.now();clicks=now-clickAt<800?clicks+1:1;clickAt=now;
   if(clicks===3){discover('platform');clicks=0;show({text:t(live.current.lang,'browser reports: ','瀏覽器回報：')+(navigator.platform||'unknown')+' · '+t(live.current.lang,'inferred file: ','推測檔名：')+live.current.filename});}
  };
  addEventListener('keydown',keydown);addEventListener('keyup',keyup);const blurProbe=()=>stopProbe(true);addEventListener('blur',blurProbe);
  document.addEventListener('pointerover',over);document.addEventListener('pointerout',out);
  document.addEventListener('focusin',over);document.addEventListener('focusout',out);document.addEventListener('click',click);
  return()=>{
   stopProbe();removeEventListener('portfolio-sbar',openSbar);removeEventListener('portfolio-instrument',openInstrument);removeEventListener('keydown',keydown);removeEventListener('keyup',keyup);removeEventListener('blur',blurProbe);
   document.removeEventListener('pointerover',over);document.removeEventListener('pointerout',out);
   document.removeEventListener('focusin',over);document.removeEventListener('focusout',out);document.removeEventListener('click',click);
  };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 /* 20. Resume reading. Position is stored on this device only. */
 useEffect(()=>{
  if(!view.startsWith('post:'))return;
  const slug=view.slice(5);if(!slug||slug.startsWith('.'))return;
  const key='eric_read:'+slug;
  const max=()=>document.documentElement.scrollHeight-innerHeight;
  const blocks=()=>Array.from(document.querySelectorAll<HTMLElement>('.article-body :is(h2,h3,p,pre,table,li)'));let anchor:{index:number;offset:number}|null=null;try{const v=JSON.parse(localStorage.getItem(key+':anchor')??'null');if(v&&Number.isInteger(v.index)&&Number.isFinite(v.offset))anchor=v;}catch{}
  let saved=0;try{saved=parseFloat(localStorage.getItem(key)||'0')||0;}catch{/* private mode */}
  const timer=window.setTimeout(()=>{
   if(saved>.08&&saved<.96&&scrollY<40&&max()>0){discover('resume');show({text:t(live.current.lang,'resume at ','接著讀 ')+Math.round(saved*100)+'%',action:{label:'↓',run:()=>{const block=anchor?blocks()[anchor.index]:null;scrollTo({top:block?scrollY+block.getBoundingClientRect().top+(anchor?.offset??0):saved*max(),behavior:reduced()?'auto':'smooth'});setToast(null);}}},7000);}
  },700);
  let frame=0;
  const save=()=>{frame=0;if(document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene||document.hidden)return;const m=max();if(m<=0)return;const p=scrollY/m;try{if(p>=.97){localStorage.removeItem(key);localStorage.removeItem(key+':anchor');}else if(p>.05){localStorage.setItem(key,p.toFixed(3));const list=blocks(),index=list.findIndex(b=>b.getBoundingClientRect().bottom>100);if(index>=0)localStorage.setItem(key+':anchor',JSON.stringify({index,offset:-list[index].getBoundingClientRect().top}));}}catch{/* ignore */}};
  const onScroll=()=>{if(!frame)frame=requestAnimationFrame(save);};
  addEventListener('scroll',onScroll,{passive:true});
  return()=>{clearTimeout(timer);cancelAnimationFrame(frame);removeEventListener('scroll',onScroll);};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[view]);

 useEffect(()=>()=>clearTimeout(toastTimer.current),[]);

 const labels=SBAR_LABEL[lang],f=sbarFacts(lang),sections=[f.s,f.b,f.a,f.r];
 const helpRows:[string,string][]=[
  ['?',t(lang,'this list','這份清單')],['g w',t(lang,'go to writing','前往週刊')],['g h',t(lang,'go to work','前往作品')],['g a',t(lang,'go to local AI','前往本地 AI')],
  ['j / k',t(lang,'next / previous entry','下一項／上一項')],[':',t(lang,'open the shell','開啟終端機')],['8',t(lang,'roll the eight ball (home)','擲八號球（首頁）')],
  ['d',t(lang,'hold over the ball: instrument','按住並指向球：儀表')],['Esc',t(lang,'close','關閉')],
 ];
 return <>
  {sbar&&<Dialog title={t(lang,'SBAR handover','SBAR 交班')} onClose={()=>setSbar(false)}>
   <div className="sbar">{sections.map((lines,i)=><section key={i}><h2>{labels[i]}</h2>{lines.map((l,j)=><p key={j}><BuildText lang={lang} text={l} delay={i*220+j*90} duration={520}/></p>)}</section>)}</div>
   <p className="hl-foot"><a href={base+(lang==='zh'?'CV_zh_TW.pdf':'CV.pdf')} target="_blank" rel="noopener noreferrer">CV ↗</a> · <a href="#/chat" onClick={()=>setSbar(false)}>{t(lang,'local AI','本地 AI')} -&gt;</a></p>
  </Dialog>}
  {help&&<Dialog title={t(lang,'keys','快捷鍵')} onClose={()=>setHelp(false)}>
   <dl className="keys">{helpRows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  </Dialog>}
  {toast&&<div className="hl-toast" role="status"><span>{toast.text}</span>{toast.action&&<button type="button" onClick={toast.action.run} aria-label={toast.text}>{toast.action.label}</button>}</div>}
 </>;
}
