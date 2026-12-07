import {backlogPace,MAX_BUILD_PACE} from './build-pace.js';
import {usableBottom} from './usable-viewport.js';
import {agentLabel,type Agent} from './agent-labels.js';
export type {Agent} from './agent-labels.js';
export type BuilderPoint={x:number;y:number};
type Point=BuilderPoint;
type Phase='waiting'|'moving'|'typing'|'returning'|'packing'|'assembling';
export type BuildTask={id:string;agent:Agent;lang:'en'|'zh';node:HTMLSpanElement;length:number;count:number;elapsed:number;delay:number;duration:number;thresholds:number[];total:number;done:boolean;paint:(count:number,running:boolean)=>void};
type Worker={agent:Agent;cursor:HTMLSpanElement|null;task:BuildTask|null;anchor:BuildTask|null;phase:Phase;point:Point;from:Point;since:number;duration:number;last:number;started:boolean;pace:number;backlog:number;width:number;wkey:string};
const agents:Agent[]=['profile','eng','care','research'];
const workers=agents.map<Worker>(agent=>({agent,cursor:null,task:null,anchor:null,phase:'waiting',point:{x:0,y:0},from:{x:0,y:0},since:0,duration:0,last:0,started:false,pace:1,backlog:0,width:0,wkey:''}));
const tasks=new Set<BuildTask>();
let scrollAt=-Infinity,scrollYBefore=0,pace=1,paceUntil=0;
const scrolling=(now:number)=>now-scrollAt<130;
const scrollSpeed=(now:number)=>now<paceUntil?pace:1;
const speed=(w:Worker,now:number)=>Math.max(w.pace,scrollSpeed(now));
let routeLease:symbol|null=null;
let mounted=false,frame=0,layer:HTMLDivElement|null=null,observer:MutationObserver|null=null,media:MediaQueryList|null=null,resize:ResizeObserver|null=null;
// The header barely moves; one measurement per frame serves every cursor and task.
let headerAt=-1,headerBottom=0;
const header=()=>{const now=performance.now();if(now-headerAt>12){headerAt=now;headerBottom=Math.max(0,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0);}return headerBottom;};
const blocked=()=>document.hidden||!!document.documentElement.dataset.gravity||!!document.documentElement.dataset.secretScene;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const ease=(p:number)=>p*p*(3-2*p);
// Inside one frame a task is measured once, not once per question asked about it.
let seen:Map<BuildTask,boolean>|null=null;
const visible=(t:BuildTask)=>{const hit=seen?.get(t);if(hit!==undefined)return hit;const r=t.node.getBoundingClientRect(),v=t.node.isConnected&&!t.node.closest('[hidden]')&&r.width>0&&r.height>0&&r.bottom>header()&&r.top<usableBottom()&&r.right>0&&r.left<innerWidth;seen?.set(t,v);return v;};
function insertion(t:BuildTask):Point{
 const ink=t.node.querySelector('.build-typed'),reserve=t.node.querySelector('.build-reserve'),range=document.createRange();
 const target=t.done?reserve:ink;
 if(target?.textContent){range.selectNodeContents(target);const r=Array.from(range.getClientRects()).pop();if(r)return {x:r.right,y:r.top};}
 if(reserve){range.selectNodeContents(reserve);const r=range.getClientRects()[0];if(r)return {x:r.left,y:r.top};}
 const r=t.node.getBoundingClientRect();return {x:r.left,y:r.top};
}
function screenInsertion(t:BuildTask):Point{
 const p=insertion(t),top=header()+3;
 return {x:clamp(p.x,2,Math.max(2,innerWidth-14)),y:clamp(p.y,top,Math.max(top,usableBottom()-24))};
}
function follow(w:Worker,t:BuildTask){
 // A typing cursor is attached to its actual insertion point. Scroll moves
 // that point with the document; it is not a new autonomous travel target.
 w.point=screenInsertion(t);
}
function ensure(w:Worker){
 if(w.cursor)return w.cursor;
 if(!layer){layer=document.createElement('div');layer.className='builder-layer';layer.setAttribute('aria-hidden','true');document.body.append(layer);}
 const c=document.createElement('span');c.className='build-cursor build-agent-cursor build-'+w.agent;c.dataset.agent=w.agent;
 // Constant, authored markup; no user input enters innerHTML.
 c.innerHTML='<i></i><svg viewBox="0 0 16 20" width="13" height="16"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" fill="currentColor" stroke="var(--paper)" stroke-width="1"/></svg><b></b>';
 layer.append(c);w.cursor=c;return c;
}
function remove(w:Worker){w.cursor?.remove();w.cursor=null;w.task=null;w.anchor=null;w.started=false;w.phase='waiting';w.last=0;w.pace=1;w.backlog=0;w.width=0;if(layer&&!layer.childElementCount){layer.remove();layer=null;}}
// A cursor is rewritten only when a value really changed. Scrolling wakes every
// frame; rewriting identical styles and reading offsetWidth after each write forced
// a synchronous layout per cursor per frame, and the cursors fell behind the page.
function put(c:HTMLElement,key:string,value:string){if(c.dataset[key]!==value)c.dataset[key]=value;}
function render(w:Worker,lang:'en'|'zh',edge=''){
 const c=ensure(w),label=agentLabel(w.agent,lang),now=performance.now();
 put(c,'backlog',String(Math.round(w.backlog)));put(c,'phase',w.phase);put(c,'scrolling',String(scrolling(now)));put(c,'pace',String(speed(w,now)));put(c,'task',w.task?.id??w.anchor?.id??'');put(c,'edge',edge);put(c,'compact',String(compactPark));
 const text=c.querySelector('b')!;
 if(text.textContent!==label){text.textContent=label;w.width=0;}
 if(w.phase==='waiting')put(c,'parked','true');else delete c.dataset.parked;
 const left=w.point.x+'px',top=w.point.y+'px';
 if(c.style.left!==left)c.style.left=left;
 if(c.style.top!==top)c.style.top=top;
 // Docked labels point inward; moving labels follow the actual screen edge.
 // The label width is measured once per label (and after fonts load), not every frame.
 const wkey=compactPark+':'+(w.phase==='waiting')+':'+innerWidth;if(wkey!==w.wkey){w.wkey=wkey;w.width=0;}
 if(!w.width)w.width=c.offsetWidth;
 put(c,'flip',String(w.point.x+w.width+12>innerWidth));
}
function beginMove(w:Worker,t:BuildTask,now:number){
 const target=screenInsertion(t);
 w.task=t;w.anchor=t;w.phase='moving';w.last=0;
 w.from={...w.point};w.since=now;// The 240 ms floor keeps the authored boot choreography readable. While the visitor scrolls
 // it must not apply: a worker that flies for 240 ms per hop never catches up with the page.
 w.duration=Math.max(scrollSpeed(now)>1?0:240,clamp(230+Math.hypot(target.x-w.from.x,target.y-w.from.y)*.6,260,820)/Math.pow(speed(w,now),.75));
}
// Every role has its own stable, compact berth in the header, beside the brand.
// No work, no visible tasks, or no registered tasks all use the same dock.
let compactPark=false;
function parkingPoint(w:Worker):Point{
 // Idle builders wait in the empty header space, right of the brand, close together.
 // If the labels do not fit (phones), they wait as bare arrows there; the label opens when they start work.
 const brand=document.querySelector<HTMLElement>('.brand')?.getBoundingClientRect(),nav=document.querySelector<HTMLElement>('.header-inner nav')?.getBoundingClientRect(),prefs=document.querySelector<HTMLElement>('.preferences')?.getBoundingClientRect();
 const zh=document.documentElement.lang.startsWith('zh'),i=agents.indexOf(w.agent),gap=8,arrow=14;
 // Measured at 10px mono: a Latin glyph is 6px, a Chinese glyph 10px; arrow, gap, padding and border add 24px.
 // An older estimate (6.2px + 28px) was too wide: the English names ("engineering") never fitted and the
 // dock fell back to bare arrows on desktop, while the Chinese names fitted.
 const estimate=agents.map(a=>[...agentLabel(a,zh?'zh':'en')].reduce((n,ch)=>n+(ch.charCodeAt(0)>255?10:6),0)+24),total=estimate.reduce((n,v)=>n+v,0)+gap*(agents.length-1);
 if(brand){
  const start=brand.right+26,stop=nav&&nav.top<brand.bottom?nav.left:prefs?prefs.left:innerWidth,y=brand.top+brand.height/2-9;
  if(start+total<stop-10){compactPark=false;const widths=agents.map((a,k)=>workers.find(x=>x.agent===a)?.cursor?.offsetWidth||estimate[k]);return {x:start+widths.slice(0,i).reduce((n,v)=>n+v+gap,0),y};}
  if(start+arrow*agents.length+8*(agents.length-1)<stop-10){compactPark=true;return {x:start+i*(arrow+8),y};}
 }
 compactPark=false;
 const viewport=window.visualViewport,left=viewport?.offsetLeft??0,width=viewport?.width??innerWidth;
 return {x:left+(width-total)/2+i*(total/agents.length),y:Math.max(header(),viewport?.offsetTop??0)+8};
}
function park(w:Worker,lang:'en'|'zh',now:number){
 const end=parkingPoint(w);w.task=null;w.last=0;
 if(w.phase==='waiting'){w.point=end;render(w,lang);return false;}
 if(w.phase!=='returning'){w.phase='returning';w.from={...w.point};w.since=now;w.duration=clamp(280+Math.hypot(end.x-w.from.x,end.y-w.from.y)*.6,320,820);}
 const p=clamp((now-w.since)/w.duration,0,1),e=ease(p);
 w.point={x:w.from.x+(end.x-w.from.x)*e,y:w.from.y+(end.y-w.from.y)*e};
 if(p>=1)w.phase='waiting';
 render(w,lang);return p<1;
}
function tick(now:number){
 seen=new Map();
 try{run(now);}finally{seen=null;}
}
function run(now:number){
 frame=0;
 if(routeLease)return;
 if(blocked()){for(const w of workers){if(w.task&&!w.task.done)w.task.paint(w.task.count,false);w.last=0;if(w.cursor)w.cursor.style.visibility='hidden';}return;}
 if(media?.matches){for(const t of tasks){if(!t.done){t.done=true;t.count=t.length;t.paint(t.length,false);}}for(const w of workers)remove(w);return;}
 let again=false;
 for(const w of workers){
  const owned=[...tasks].filter(t=>t.agent===w.agent&&t.node.isConnected);
  const lang=owned[0]?.lang??(document.documentElement.lang.startsWith('zh')?'zh':'en'),pending=owned.filter(t=>!t.done);
  if(!w.started){w.started=true;w.phase='waiting';w.point=parkingPoint(w);render(w,lang);again=again||pending.some(visible);continue;}
  if(w.anchor&&!tasks.has(w.anchor))w.anchor=null;
  // Weight by the visible fraction, but include the earlier text in any task
  // whose next lines are visible: the worker must reach those lines first.
  let visibleChars=0,unfinished=0,remainingMs=0;
  for(const t of owned){if(!visible(t))continue;const box=t.node.getBoundingClientRect(),fraction=clamp((Math.min(box.bottom,usableBottom())-Math.max(box.top,header()))/Math.max(1,box.height),0,1);visibleChars+=t.length*fraction;if(!t.done){unfinished+=(t.length-t.count)*fraction;remainingMs+=Math.max(0,t.duration+t.delay-t.elapsed);}}
  w.backlog=remainingMs;w.pace=backlogPace(remainingMs,unfinished/Math.max(1,visibleChars),scrollSpeed(now));
  if(w.cursor)w.cursor.style.visibility='visible';
  if(w.task&&(w.task.done||!visible(w.task)||!tasks.has(w.task))){
   if(!w.task.done)w.task.paint(w.task.count,false);
   if(w.task.done&&visible(w.task))w.point=screenInsertion(w.task);w.anchor=w.task;w.task=null;w.last=0;
  }
  if(!w.task){
   const next=pending.filter(visible).sort((a,b)=>a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)[0];
   if(next)beginMove(w,next,now);
   else{if(park(w,lang,now))again=true;continue;}
  }
  const t=w.task!;
  if(w.phase==='moving'){
   const end=screenInsertion(t),p=clamp((now-w.since)/w.duration,0,1),e=ease(p);
   w.point={x:w.from.x+(end.x-w.from.x)*e,y:w.from.y+(end.y-w.from.y)*e};
   if(p>=1){w.phase='typing';w.last=now;t.paint(t.count,true);}
   render(w,lang);again=true;continue;
  }
  w.phase='typing';follow(w,t);t.paint(t.count,true);
  if(w.last)t.elapsed+=Math.min(50,Math.max(0,now-w.last))*speed(w,now);w.last=now;
  if(w.cursor)w.cursor.dataset.pace=String(speed(w,now));
  if(t.elapsed>=t.delay){
   const progress=Math.min(1,(t.elapsed-t.delay)/Math.max(1,t.duration))*t.total;
   let n=0;while(n<t.thresholds.length&&t.thresholds[n]<=progress)n++;
   if(n>=t.length){t.count=t.length;t.done=true;t.paint(t.length,false);w.last=0;}
   else if(n!==t.count){t.count=n;t.paint(n,true);}
  }
  render(w,lang);again=true;
 }
 if(again)wake();
}
export function wake(){if(mounted&&!frame)frame=requestAnimationFrame(tick);}
// Called after React commits the actual typed glyphs. Keep the visible pointer
// on the insertion point, including at a newly wrapped line.
export function syncBuildInsertion(id:string){const w=workers.find(w=>w.task?.id===id&&w.phase==='typing');if(!routeLease&&w?.task&&w.cursor&&!blocked()&&visible(w.task)){w.point=screenInsertion(w.task);render(w,w.task.lang);}}
function onScroll(){
 const y=window.scrollY,delta=Math.abs(y-scrollYBefore);if(delta<.5)return;
 const now=performance.now(),dt=Math.max(16,Math.min(160,now-scrollAt));
 scrollYBefore=y;scrollAt=now;
 if(blocked()||routeLease)return;
 for(const w of workers)if(w.phase==='typing'&&w.task&&w.cursor&&visible(w.task)){follow(w,w.task);render(w,w.task.lang);}
 // A deliberate fast pass buys a short catch-up budget; a slow scroll keeps the authored cadence.
 const boost=clamp(1+Math.max(0,delta/dt-.65)*2.4,1,MAX_BUILD_PACE);
 pace=Math.max(now<paceUntil?pace:1,boost);
 if(boost>1)paceUntil=now+1800;
 wake();
}
function start(){
 scrollYBefore=window.scrollY;scrollAt=-Infinity;pace=1;paceUntil=0;
 media=matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener('change',wake);
 observer=new MutationObserver(wake);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene','data-theme','lang']});
 resize=new ResizeObserver(wake);resize.observe(document.body);
 window.addEventListener('scroll',onScroll,{passive:true,capture:true});window.addEventListener('resize',wake,{passive:true});window.visualViewport?.addEventListener('resize',wake);window.visualViewport?.addEventListener('scroll',wake);document.addEventListener('visibilitychange',wake);void document.fonts.ready.then(()=>{for(const w of workers)w.width=0;wake();});
}
function stop(){
 cancelAnimationFrame(frame);frame=0;routeLease=null;observer?.disconnect();observer=null;resize?.disconnect();resize=null;media?.removeEventListener('change',wake);media=null;
 window.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',wake);window.visualViewport?.removeEventListener('resize',wake);window.visualViewport?.removeEventListener('scroll',wake);document.removeEventListener('visibilitychange',wake);for(const w of workers)remove(w);
}
/** The team belongs to the application, not to the current route's tasks. */
export function mountBuildAgents(){mounted=true;start();wake();return()=>{mounted=false;stop();};}
export function registerBuildTask(task:BuildTask){tasks.add(task);wake();return()=>{tasks.delete(task);wake();};}

/** Borrow the original workers for a route job. Their coordinates are shared
 * with typing, so every handoff starts from the actual current cursor. */
export function borrowRouteBuilders(direction:'in'|'out'){
 const lease=Symbol('route'),lang=document.documentElement.lang.startsWith('zh')?'zh':'en';
 routeLease=lease;
 for(const w of workers){
  if(!w.started){w.started=true;w.phase='waiting';w.point=parkingPoint(w);}
  if(w.task&&!w.task.done)w.task.paint(w.task.count,false);
  w.task=null;w.last=0;w.backlog=0;w.pace=1;
  render(w,lang);
 }
 const position=(agent:Agent)=>({...workers.find(w=>w.agent===agent)!.point});
 const dock=(agent:Agent)=>parkingPoint(workers.find(w=>w.agent===agent)!);
 const move=(agent:Agent,point:Point,stage:'travel'|'carry'|'return',lit=true)=>{
  if(routeLease!==lease)return;
  const w=workers.find(w=>w.agent===agent)!;w.point=point;w.phase=!lit?'waiting':direction==='out'?'packing':'assembling';
  render(w,lang);w.cursor!.style.visibility='visible';if(lit)w.cursor!.dataset.routeStage=stage;else delete w.cursor!.dataset.routeStage;
 };
 const release=()=>{
  if(routeLease!==lease)return;routeLease=null;
  for(const w of workers){
   if(w.cursor)delete w.cursor.dataset.routeStage;
   if(w.phase==='packing'||w.phase==='assembling'){w.phase='moving';w.task=null;}
  }
  wake();
 };
 return {position,dock,move,release};
}
export function finishAssembledText(units:HTMLElement[]){
 for(const t of tasks)if(!t.done&&visible(t)&&units.some(node=>node.contains(t.node))){t.done=true;t.count=t.length;t.paint(t.length,false);}
}
