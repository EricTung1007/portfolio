import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {type GravityMode,gravityModes} from './gravity-mode.js';
import {isMachineScene} from './oracle-machine-engine.js';
type SceneModules={Billiards:typeof import('./billiards.js').Billiards;OracleSplit:typeof import('./oracle-split.js').OracleSplit};
// Both scenes leave the main chunk. They are fetched right after first paint, so the
// ball summon below normally finds them ready; if not, its locate loop keeps waiting.
let sceneModules:SceneModules|null=null,sceneLoad:Promise<SceneModules>|null=null;
function loadScenes(){
 sceneLoad??=Promise.all([import('./billiards.js'),import('./oracle-split.js')]).then(([b,o])=>sceneModules={Billiards:b.Billiards,OracleSplit:o.OracleSplit}).catch(e=>{sceneLoad=null;throw e;});
 return sceneLoad;
}
if(typeof window!=='undefined'){const idle=()=>{loadScenes().catch(()=>{});};const w=window as Window&{requestIdleCallback?:(cb:()=>void,o?:{timeout:number})=>number};if(document.readyState==='complete')(w.requestIdleCallback?w.requestIdleCallback(idle,{timeout:1500}):setTimeout(idle,200));else addEventListener('load',()=>w.requestIdleCallback?w.requestIdleCallback(idle,{timeout:1500}):setTimeout(idle,200),{once:true});}
import {discover,saveVisit} from './visitor-memory.js';
import './secret-scenes.css';
type Lang='en'|'zh';type Scene='billiards'|'disassemble'|'forty-two'|'pong'|'pendulum'|'minerva'|'ouroboros';
let machines:typeof import('./oracle-machines.js')|null=null;
let machinesLoad:Promise<typeof import('./oracle-machines.js')>|null=null;
function loadMachines(){return machinesLoad??=import('./oracle-machines.js').then(m=>machines=m).catch(e=>{machinesLoad=null;throw e;});}
let storyModule:typeof import('./forty-two.js')|null=null;
let storyLoad:Promise<typeof import('./forty-two.js')>|null=null;
function loadStory(){return storyLoad??=import('./forty-two.js').then(m=>storyModule=m).catch(e=>{storyLoad=null;throw e;});}
export function SecretScenes({lang,view}:{lang:Lang;view:string}){
 const [scene,setScene]=useState<Scene|null>(null),[source,setSource]=useState<HTMLCanvasElement|null>(null);
 const [,setScenesReady]=useState(!!sceneModules);
 useEffect(()=>{if(!sceneModules)loadScenes().then(()=>setScenesReady(true),()=>{});},[]);
 const initialGravity=useRef<GravityMode>('earth');
 const [documents,setDocuments]=useState(false);const topicDocuments=useRef(false);
 const pending=useRef<Scene|null>(null),running=useRef(false),route=useRef(view);route.current=view;
 const frame=useRef(0),priorFocus=useRef<HTMLElement|null>(null),sceneHash=useRef(''),gravityReturn=useRef<(()=>void)|null>(null);
 useEffect(()=>{
  let deferred:Scene|null=null,deferredRoute='',beforeRepairPaint=0;
  const html=document.documentElement;
  const clearHandoff=()=>{delete html.dataset.sceneHandoff;delete html.dataset.ballSummon;delete html.dataset.poolPending;};
 const activate=(e:Event)=>{
   const request=(e as CustomEvent<string>).detail;
   const docs=request==='minerva-documents'||request==='ouroboros-documents';
   const mode=docs?request.slice(0,-10):request;
   if(running.current){if((mode==='minerva'||mode==='ouroboros')&&html.dataset.secretScene===mode){topicDocuments.current=docs;setDocuments(docs);}return;}
   if(pending.current||deferred)return;
   if(html.dataset.sceneHandoff!==mode){topicDocuments.current=docs;setDocuments(docs);}
   if(mode!=='billiards'&&mode!=='disassemble'&&mode!=='forty-two'&&!isMachineScene(mode))return;
   if(html.dataset.sceneHandoff!==mode){const g=html.dataset.gravity as GravityMode;initialGravity.current=gravityModes.includes(g)?g:'earth';}
   if(isMachineScene(mode))loadMachines().catch(()=>{});else if(mode==='forty-two')loadStory().catch(()=>{});else loadScenes().catch(()=>{});
   if(html.dataset.gravity&&mode==='billiards'){
    priorFocus.current=document.activeElement as HTMLElement|null;if(priorFocus.current?.matches('input,textarea,[contenteditable]'))priorFocus.current.blur();
    let accepted=false;window.dispatchEvent(new CustomEvent('portfolio-gravity-pool',{detail:{accept:(ball:HTMLCanvasElement,resume:()=>void)=>{accepted=true;gravityReturn.current=resume;sceneHash.current=location.hash;running.current=true;html.dataset.sceneHandoff=mode;html.style.setProperty('--pool-source','1');setSource(ball);setScene(mode);discover(mode);}}}));if(accepted)return;
   }
   if(html.dataset.gravity){deferred=mode;deferredRoute=location.hash;beforeRepairPaint=Number(document.querySelector<HTMLCanvasElement>('.persistent-ball canvas')?.dataset.paintCount)||0;html.dataset.sceneHandoff=mode;html.dataset.ballSummon='true';priorFocus.current=document.activeElement as HTMLElement|null;if(priorFocus.current?.matches('input,textarea,[contenteditable]'))priorFocus.current.blur();window.dispatchEvent(new Event('portfolio-gravity-restore'));return;}
   const handoff=html.dataset.sceneHandoff===mode;
   pending.current=mode;sceneHash.current=location.hash;if(mode==='billiards')html.dataset.poolPending='true';html.dataset.ballSummon='true';if(!handoff)priorFocus.current=document.activeElement as HTMLElement|null;
   // On touch devices, close the terminal keyboard before measuring the game viewport.
   if(priorFocus.current?.matches('input,textarea,[contenteditable]'))priorFocus.current.blur();
   // The persistent source exists on every route. No forced trip via the homepage.
   let start=performance.now(),stable=0,lastRect='';
   const locate=(now:number)=>{
    if(location.hash!==sceneHash.current){pending.current=null;clearHandoff();return;}
    if(html.dataset.routeTransition){frame.current=requestAnimationFrame(locate);return;}
    const ball=document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas');
    if(!ball){if(now-start<3500){frame.current=requestAnimationFrame(locate);}else{pending.current=null;clearHandoff();}return;}
    const r=ball.getBoundingClientRect(),cy=r.top+(Number(ball.dataset.ballCenterY)||r.height*.49),radius=Number(ball.dataset.ballDiameter)/2||r.height*.4,key=[r.left,r.top,r.width,r.height,window.visualViewport?.height].map(n=>Math.round(Number(n)||0)).join(',');if(key===lastRect)stable++;else stable=0;lastRect=key;
    // Wait for the persistent topic sculpture to seal before borrowing the sphere.
    const topicSealed=!Number(ball.dataset.topicOpen);
    const viewportReady=cy-radius>=0&&cy+radius<=innerHeight&&ball.width>0&&Number(ball.dataset.ballDiameter)>0&&topicSealed;
    const repairedFrame=!handoff||Number(ball.dataset.paintCount)>beforeRepairPaint;
    if(isMachineScene(mode)?!machines:mode==='forty-two'?!storyModule:!sceneModules){if(now-start<3500){frame.current=requestAnimationFrame(locate);}else{pending.current=null;clearHandoff();}return;}
    if(!topicSealed){if(now-start<3500){frame.current=requestAnimationFrame(locate);}else{pending.current=null;clearHandoff();}return;}
    if((viewportReady&&repairedFrame&&stable>=(mode==='billiards'?1:3))||(ball.width>0&&Number(ball.dataset.ballDiameter)>0&&(now-start>1100||matchMedia('(prefers-reduced-motion: reduce)').matches))){
     running.current=true;pending.current=null;if(mode==='billiards')html.style.setProperty('--pool-source','1');setSource(ball);setScene(mode);if(mode!=='forty-two')discover(mode);return;
    }frame.current=requestAnimationFrame(locate);
   };frame.current=requestAnimationFrame(locate);
  };
  const resume=()=>{const next=deferred;deferred=null;if(next&&location.hash===deferredRoute)activate(new CustomEvent('portfolio-scene',{detail:topicDocuments.current&& (next==='minerva'||next==='ouroboros')?next+'-documents':next}));else if(next)clearHandoff();};window.addEventListener('portfolio-gravity-restored',resume);
  const cancel=()=>{if(running.current)return;deferred=null;if(pending.current)cancelAnimationFrame(frame.current);pending.current=null;clearHandoff();};
  const cancelPending=(e:KeyboardEvent)=>{
   // Registered before any scene mounts, so it runs before a scene's own Escape. In a scene the terminal stays live:
   // Escape typed in it puts the terminal away (log closed, caret out); the next Escape leaves the scene.
   if(e.key==='Escape'&&running.current&&e.target instanceof Element&&e.target.closest('.site-footer')){e.preventDefault();e.stopImmediatePropagation();window.dispatchEvent(new Event('portfolio-terminal-dismiss'));return;}
   if(e.key==='Escape')cancel();
  };
  window.addEventListener('keydown',cancelPending,true);window.addEventListener('portfolio-scene-cancel',cancel);window.addEventListener('hashchange',cancel);window.addEventListener('portfolio-scene',activate);
  return()=>{window.removeEventListener('portfolio-scene',activate);window.removeEventListener('portfolio-gravity-restored',resume);window.removeEventListener('keydown',cancelPending,true);window.removeEventListener('portfolio-scene-cancel',cancel);window.removeEventListener('hashchange',cancel);cancelAnimationFrame(frame.current);gravityReturn.current?.();gravityReturn.current=null;clearHandoff();};
 },[]);
 useLayoutEffect(()=>{
  if(!scene)return;const root=document.getElementById('root');const old=document.body.style.overflow;document.body.style.overflow='hidden';
  // The footer folds to its prompt (links and build line belong to the page the scene has taken over). The prompt
  // slides to its new place instead of jumping, and the scene reserves the folded height from its first frame.
  const dock=document.querySelector<HTMLElement>('.site-footer'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slide=(from:number,to:number)=>{if(!dock||calm||from===to)return;dock.getAnimations().find(a=>a.id==='scene-dock')?.cancel();const a=dock.animate([{transform:`translateY(${from-to}px)`},{transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.7,.2,1)'});a.id='scene-dock';};
  const tall=dock?dock.getBoundingClientRect().height:0;document.documentElement.dataset.secretScene=scene;
  const short=dock?dock.getBoundingClientRect().height:0;document.documentElement.style.setProperty('--terminal-footer-height',short+'px');slide(tall,short);
  // The scene owns the page, but the footer terminal is the same object it always was: it stays live on top.
  // Everything else in the root is sealed (inert), and anything the page adds meanwhile is sealed too.
  const sealed=new Set<Element>(),seal=()=>{if(!root)return;for(const n of Array.from(root.children)){if(n.matches('.site-footer,.gravity-footer-spacer')||n.hasAttribute('inert'))continue;n.setAttribute('inert','');sealed.add(n);}};
  seal();const sealing=root?new MutationObserver(seal):null;sealing?.observe(root!,{childList:true});
  const stopWheel=(e:WheelEvent)=>{if(scene==='billiards')e.preventDefault();};if(scene==='billiards')window.addEventListener('wheel',stopWheel,{passive:false,capture:true});
  const block=(e:KeyboardEvent)=>{if(e.key==='Tab'){const nodes=Array.from(document.querySelectorAll<HTMLElement>('.secret-scene button:not(:disabled),.secret-scene input:not(:disabled),.secret-scene select:not(:disabled),.secret-scene a[href],.secret-scene canvas[tabindex],.site-footer input:not(:disabled),.site-footer button:not(:disabled),.site-footer a[href]')).filter(n=>n.getClientRects().length&&n.tabIndex>=0&&getComputedStyle(n).visibility!=='hidden'&&Number(getComputedStyle(n).opacity)>0&&!n.closest('[data-transitioning=true] .scene-controls,[data-closing=true] .scene-controls'));if(nodes.length){const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}return;}if(e.key==='Escape')return;if(e.target instanceof Element&&e.target.closest('.secret-scene'))e.stopPropagation();};
  window.addEventListener('keydown',block);
  return()=>{document.body.style.overflow=old;sealing?.disconnect();sealed.forEach(n=>n.removeAttribute('inert'));const folded=dock?dock.getBoundingClientRect().height:0;delete document.documentElement.dataset.secretScene;const full=dock?dock.getBoundingClientRect().height:0;document.documentElement.style.setProperty('--terminal-footer-height',full+'px');slide(folded,full);window.removeEventListener('keydown',block);window.removeEventListener('wheel',stopWheel,true);};
 },[scene]);
 const close=(target?:string)=>{const next=target?.startsWith('scene:')?target.slice(6):'',href=next?undefined:target;delete document.documentElement.dataset.sceneHandoff;delete document.documentElement.dataset.ballSummon;delete document.documentElement.dataset.poolPending;setScene(null);setSource(null);running.current=false;requestAnimationFrame(()=>{gravityReturn.current?.();gravityReturn.current=null;const changed=location.hash!==sceneHash.current;if(href&&!changed)location.hash=href;window.dispatchEvent(new Event('portfolio-scene-closed'));if(next==='forty-two'){window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:next}));return;}if(href||changed)return;const f=priorFocus.current;if(f?.isConnected&&f.getClientRects().length&&f.getBoundingClientRect().top>=0&&f.getBoundingClientRect().bottom<=innerHeight&&!(matchMedia('(pointer: coarse)').matches&&f.matches('input,textarea,[contenteditable]')))f.focus({preventScroll:true});else document.querySelector<HTMLCanvasElement>('.persistent-ball[data-background=false] .ball-canvas')?.focus({preventScroll:true});});};
 if(scene&&isMachineScene(scene)&&machines){const Machine=machines.OracleMachines;return createPortal(<Machine mode={scene} lang={lang} source={source} initialGravity={initialGravity.current} documents={documents} onDocuments={v=>{topicDocuments.current=v;setDocuments(v);}} onClose={close}/>,document.body);}
 if(scene==='forty-two'&&storyModule){const Story=storyModule.FortyTwo;return createPortal(<Story lang={lang} source={source} onClose={close}/>,document.body);}
 if(!scene||!sceneModules)return null;
 const {Billiards,OracleSplit}=sceneModules;
 return createPortal(scene==='billiards'?<Billiards lang={lang} source={source} onClose={close}/>:<OracleSplit lang={lang} source={source} onClose={close}/>,document.body);
}
export function VisitMemory({view}:{lang:Lang;view:string}){
 const route=useRef(view);route.current=view;
 useEffect(()=>{let timer=0;const save=()=>saveVisit(route.current,scrollY,__BUILD_COMMIT__);const scroll=()=>{clearTimeout(timer);timer=window.setTimeout(save,300);};const visibility=()=>{if(document.hidden)save();};window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',visibility);save();return()=>{clearTimeout(timer);window.removeEventListener('scroll',scroll);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',visibility);};},[]);
 useEffect(()=>{const id=requestAnimationFrame(()=>saveVisit(view,scrollY,__BUILD_COMMIT__));if(view.startsWith('post:.'))discover(view.slice(6)==='answer'?'answer':view.slice(6));if(view.startsWith('missing:'))discover('not-found');return()=>cancelAnimationFrame(id);},[view]);
 // Visits are still recorded (boot self-check, git diff --since-last-visit); the banner that offered to restore them is gone.
 return null;
}
type Provenance={first?:{sha:string;date:string};last?:{sha:string;date:string};line?:number;changes?:{field:string;before:unknown;after:unknown}[]};
type Manifest={complete:boolean;records:Record<string,Provenance>};
export function ProfileBlame({lang,view}:{lang:Lang;view:string}){
 const [enabled,setEnabled]=useState(false),[data,setData]=useState<Manifest|null>(null),[failed,setFailed]=useState(false);const route=useRef(view);route.current=view;
 useEffect(()=>{const h=(e:Event)=>{if((e as CustomEvent<string>).detail!=='blame')return;if(route.current!=='home')location.hash='#/portfolio';setEnabled(v=>!v);window.scrollTo({top:0,behavior:'instant'});};window.addEventListener('portfolio-scene',h);return()=>window.removeEventListener('portfolio-scene',h);},[]);
 useEffect(()=>{if(!enabled||data)return;setFailed(false);const c=new AbortController();fetch(import.meta.env.BASE_URL+'profile-provenance.json',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('not available');return r.json();}).then((v:Manifest)=>setData(v)).catch(e=>{if(e.name!=='AbortError')setFailed(true);});return()=>c.abort();},[enabled,data]);
 useEffect(()=>{if(!enabled||view!=='home')return;const nodes=Array.from(document.querySelectorAll<HTMLElement>('[data-provenance]'));if(nodes.length&&data)discover('blame');const labels:HTMLElement[]=[];for(const el of nodes){const key=el.dataset.provenance??'',r=data?.records[key];const wrap=document.createElement('div');wrap.className='provenance-note';const first=document.createElement('span');first.textContent=r?.first?(data?.complete?'first ':'first known ')+r.first.date+' · '+r.first.sha.slice(0,7):lang==='zh'?'來源：公開履歷 JSON':'source: public profile JSON';wrap.append(first);
 if(r?.last){const last=document.createElement('a');last.textContent='last '+r.last.date+' · '+r.last.sha.slice(0,7)+' ↗';last.href='https://github.com/EricTung1007/portfolio/commit/'+r.last.sha;last.target='_blank';last.rel='noopener noreferrer';wrap.append(last);if(r.first&&r.first.sha!==r.last.sha){const diff=document.createElement('a');diff.textContent='diff ↗';diff.href='https://github.com/EricTung1007/portfolio/compare/'+r.first.sha+'...'+r.last.sha;diff.target='_blank';diff.rel='noopener noreferrer';wrap.append(diff);}}
 const src=document.createElement('a');src.textContent='git blame ↗';src.href='https://github.com/EricTung1007/portfolio/blame/'+__BUILD_COMMIT__+'/src/data/knowledge.json'+(r?.line?'#L'+r.line:'');src.target='_blank';src.rel='noopener noreferrer';wrap.append(src);if(r?.changes?.length){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent=lang==='zh'?'此項紀錄的最近變更':'last changes to this record';details.append(summary);for(const change of r.changes){const pre=document.createElement('pre');pre.textContent=change.field+'\n- '+JSON.stringify(change.before,null,2)+'\n+ '+JSON.stringify(change.after,null,2);details.append(pre);}wrap.append(details);}el.append(wrap);labels.push(wrap);}
 return()=>labels.forEach(el=>el.remove());
 },[enabled,view,data,lang]);
 if(!enabled||view!=='home')return null;
 return <aside className="blame-banner"><span>git blame · {failed?(lang==='zh'?'歷史索引未產生，顯示原始碼連結。':'History index unavailable; source links only.'):data?.complete?'full history':data?'partial history':'loading'}</span><button onClick={()=>setEnabled(false)}>[x]</button></aside>;
}
