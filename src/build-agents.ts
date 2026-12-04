import {protectedRects} from './trace-protection.js';
import {backlogPace,MAX_BUILD_PACE} from './build-pace.js';
export type Agent='profile'|'eng'|'care'|'research';
type Point={x:number;y:number};
type Phase='waiting'|'moving'|'typing'|'leaving';
export type BuildTask={id:string;agent:Agent;lang:'en'|'zh';node:HTMLSpanElement;length:number;count:number;elapsed:number;delay:number;duration:number;thresholds:number[];total:number;done:boolean;paint:(count:number,running:boolean)=>void};
type Worker={agent:Agent;cursor:HTMLSpanElement|null;task:BuildTask|null;anchor:BuildTask|null;phase:Phase;point:Point;from:Point;since:number;duration:number;last:number;started:boolean;pace:number;backlog:number};
const agents:Agent[]=['profile','eng','care','research'];
const workers=agents.map<Worker>(agent=>({agent,cursor:null,task:null,anchor:null,phase:'waiting',point:{x:0,y:0},from:{x:0,y:0},since:0,duration:0,last:0,started:false,pace:1,backlog:0}));
const tasks=new Set<BuildTask>();
const labels={profile:'識別',eng:'工程',care:'臨床',research:'研究'};
let scrollAt=-Infinity,scrollYBefore=0,pace=1,paceUntil=0;
const scrolling=(now:number)=>now-scrollAt<130;
const scrollSpeed=(now:number)=>now<paceUntil?pace:1;
const speed=(w:Worker,now:number)=>Math.max(w.pace,scrollSpeed(now));
let frame=0,layer:HTMLDivElement|null=null,observer:MutationObserver|null=null,media:MediaQueryList|null=null,resize:ResizeObserver|null=null;
const header=()=>Math.max(0,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0);
const blocked=()=>document.hidden||!!document.documentElement.dataset.gravity||!!document.documentElement.dataset.secretScene;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const ease=(p:number)=>p*p*(3-2*p);
const visible=(t:BuildTask)=>{const r=t.node.getBoundingClientRect();return t.node.isConnected&&!t.node.closest('[hidden]')&&r.width>0&&r.height>0&&r.bottom>header()&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
function insertion(t:BuildTask):Point{
 const ink=t.node.querySelector('.build-typed'),reserve=t.node.querySelector('.build-reserve'),range=document.createRange();
 const target=t.done?reserve:ink;
 if(target?.textContent){range.selectNodeContents(target);const r=Array.from(range.getClientRects()).pop();if(r)return {x:r.right,y:r.top};}
 if(reserve){range.selectNodeContents(reserve);const r=range.getClientRects()[0];if(r)return {x:r.left,y:r.top};}
 const r=t.node.getBoundingClientRect();return {x:r.left,y:r.top};
}
function screenInsertion(t:BuildTask):Point{
 const p=insertion(t),top=header()+3;
 return {x:clamp(p.x,2,Math.max(2,innerWidth-14)),y:clamp(p.y,top,Math.max(top,innerHeight-24))};
}
function follow(w:Worker,t:BuildTask,now:number){
 const target=screenInsertion(t);
 if(!scrolling(now)){w.point=target;return;}
 // The worker steers through viewport space while the document moves beneath it.
 const dx=target.x-w.point.x,dy=target.y-w.point.y,d=Math.hypot(dx,dy),step=Math.min(d,24+12*speed(w,now));
 if(d>0)w.point={x:w.point.x+dx*step/d,y:w.point.y+dy*step/d};
}
function ensure(w:Worker){
 if(w.cursor)return w.cursor;
 if(!layer){layer=document.createElement('div');layer.className='builder-layer';layer.setAttribute('aria-hidden','true');document.body.append(layer);}
 const c=document.createElement('span');c.className='build-cursor build-agent-cursor build-'+w.agent;c.dataset.agent=w.agent;
 // Constant, authored markup; no user input enters innerHTML.
 c.innerHTML='<i></i><svg viewBox="0 0 16 20" width="13" height="16"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" fill="currentColor" stroke="var(--paper)" stroke-width="1"/></svg><b></b>';
 layer.append(c);w.cursor=c;return c;
}
function remove(w:Worker){w.cursor?.remove();w.cursor=null;w.task=null;w.anchor=null;w.started=false;w.phase='waiting';w.last=0;w.pace=1;w.backlog=0;if(layer&&!layer.childElementCount){layer.remove();layer=null;}}
function render(w:Worker,lang:'en'|'zh',edge=''){
 const c=ensure(w),label=lang==='zh'?labels[w.agent]:w.agent;
 c.dataset.backlog=String(Math.round(w.backlog));c.dataset.phase=w.phase;c.dataset.scrolling=String(scrolling(performance.now()));c.dataset.pace=String(speed(w,performance.now()));c.dataset.task=w.task?.id??w.anchor?.id??'';c.dataset.edge=edge;
 c.querySelector('b')!.textContent=label+(w.phase==='waiting'?(lang==='zh'?' · 待命':' · waiting')+edge:'');
 c.style.left=w.point.x+'px';c.style.top=w.point.y+'px';
 // Freeze the label orientation while moving out so the entire glyph exits
 // before removal. During work, avoid placing the label beyond the viewport.
 if(w.phase!=='leaving')c.dataset.flip=String(w.point.x+c.offsetWidth+12>innerWidth);
}
function beginMove(w:Worker,t:BuildTask,now:number){
 const target=screenInsertion(t),first=!w.started;
 w.task=t;w.anchor=t;w.phase='moving';w.last=0;
 if(first){w.started=true;w.point={x:target.x<innerWidth/2?-100:innerWidth+100,y:clamp(target.y,header()+5,innerHeight-20)};}
 w.from={...w.point};w.since=now;w.duration=clamp(170+Math.hypot(target.x-w.from.x,target.y-w.from.y)*.48,180,650)/Math.pow(speed(w,now),.75);
}
type Parking={blocked:DOMRect[];occupied:DOMRect[]};
function park(w:Worker,lang:'en'|'zh',parking:Parking){
 const c=ensure(w),label=lang==='zh'?labels[w.agent]:w.agent;
 c.dataset.phase='waiting';c.dataset.flip='true';c.dataset.parked='true';c.querySelector('b')!.textContent=label+(lang==='zh'?' · 待命':' · waiting');
 const top=Math.ceil(header()+8),right=innerWidth-8,bottom=innerHeight-8;
 const overlaps=(a:DOMRect,b:DOMRect)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
 const free=(box:DOMRect)=>!parking.blocked.some(b=>overlaps(box,b))&&!parking.occupied.some(b=>overlaps(box,b));
 // Prefer a tidy right-edge stack, then the left edge, then interior gaps.
 // Use actual measured glyph/label dimensions, not desktop-only constants.
 let found:DOMRect|null=null;
 for(const compact of [false,true]){
  c.dataset.parkCompact=String(compact);
  if(compact)c.querySelector('b')!.textContent=label;
  const wdt=c.offsetWidth,hgt=c.offsetHeight;
  const xs=[right-wdt,8,...Array.from({length:Math.max(0,Math.floor((right-wdt-8)/48))},(_,i)=>right-wdt-(i+1)*48)];
  for(const x of xs){if(x<8||x+wdt>right)continue;for(let y=top;y+hgt<=bottom;y+=Math.max(12,hgt+5)){const box=new DOMRect(x,y,wdt,hgt);if(free(box)){found=box;break;}}if(found)break;}
  if(found)break;
 }
 if(!found){c.style.visibility='hidden';c.dataset.parked='unavailable';return;}
 parking.occupied.push(found);c.style.visibility='visible';w.point={x:found.right-12,y:found.top-4};c.style.left=w.point.x+'px';c.style.top=w.point.y+'px';c.dataset.edge='';
 c.dataset.backlog=String(Math.round(w.backlog));c.dataset.scrolling=String(scrolling(performance.now()));c.dataset.pace=String(speed(w,performance.now()));c.dataset.task=w.anchor?.id??'';
}
function wait(w:Worker,lang:'en'|'zh',parking:Parking){
 if(!w.started||!w.anchor)return;
 w.task=null;w.phase='waiting';w.last=0;
 park(w,lang,parking);
}
function tick(now:number){
 frame=0;
 if(blocked()){for(const w of workers){if(w.task&&!w.task.done)w.task.paint(w.task.count,false);w.last=0;if(w.cursor)w.cursor.style.visibility='hidden';}return;}
 if(media?.matches){for(const t of tasks){if(!t.done){t.done=true;t.count=t.length;t.paint(t.length,false);}}for(const w of workers)remove(w);return;}
 let again=false,parking:Parking|null=null;
 for(const w of workers){
  const owned=[...tasks].filter(t=>t.agent===w.agent&&t.node.isConnected);
  if(!owned.length){remove(w);continue;}
  const lang=owned[0].lang,pending=owned.filter(t=>!t.done);
  // Weight by the visible fraction, but include the earlier text in any task
  // whose next lines are visible: the worker must reach those lines first.
  let visibleChars=0,unfinished=0,remainingMs=0;
  for(const t of owned){if(!visible(t))continue;const box=t.node.getBoundingClientRect(),fraction=clamp((Math.min(box.bottom,innerHeight)-Math.max(box.top,header()))/Math.max(1,box.height),0,1);visibleChars+=t.length*fraction;if(!t.done){unfinished+=(t.length-t.count)*fraction;remainingMs+=Math.max(0,t.duration+t.delay-t.elapsed);}}
  w.backlog=remainingMs;w.pace=backlogPace(remainingMs,unfinished/Math.max(1,visibleChars),scrollSpeed(now));
  if(w.cursor){w.cursor.style.visibility='visible';delete w.cursor.dataset.parked;delete w.cursor.dataset.parkCompact;}
  if(w.task&&(w.task.done||!visible(w.task)||!tasks.has(w.task))){
   if(!w.task.done)w.task.paint(w.task.count,false);
   if(w.task.done&&visible(w.task)&&!scrolling(now))w.point=insertion(w.task);w.anchor=w.task;w.task=null;w.last=0;
  }
  if(!pending.length){
   if(!w.started||!w.cursor)continue;
   if(w.phase!=='leaving'){
    w.from={...w.point};w.since=now;w.duration=clamp(300+Math.min(w.point.x,Math.max(0,innerWidth-w.point.x))*.5,350,700);w.phase='leaving';
    w.cursor.dataset.exitSide=w.point.x<innerWidth/2?'left':'right';
   }
   const p=clamp((now-w.since-110)/w.duration,0,1),end=w.cursor.dataset.exitSide==='left'?-w.cursor.offsetWidth-32:innerWidth+w.cursor.offsetWidth+32;
   w.point={x:w.from.x+(end-w.from.x)*ease(p),y:w.from.y-18*ease(p)};render(w,lang);
   if(p>=1)remove(w);else again=true;
   continue;
  }
  if(!w.task){
   const next=pending.filter(visible).sort((a,b)=>a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)[0];
   if(next){beginMove(w,next,now);}
   else{if(!parking){parking={blocked:[...protectedRects(),...Array.from(tasks).filter(visible).map(t=>t.node.getBoundingClientRect())],occupied:workers.filter(other=>other!==w&&other.cursor&&other.phase!=='waiting').map(other=>other.cursor!.getBoundingClientRect())};}wait(w,lang,parking);continue;}
  }
  const t=w.task!;
  if(w.phase==='moving'){
   const end=screenInsertion(t),p=clamp((now-w.since)/w.duration,0,1),e=ease(p);
   w.point={x:w.from.x+(end.x-w.from.x)*e,y:w.from.y+(end.y-w.from.y)*e};
   if(p>=1){w.phase='typing';w.last=now;t.paint(t.count,true);}
   render(w,lang);again=true;continue;
  }
  w.phase='typing';follow(w,t,now);t.paint(t.count,true);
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
export function wake(){if(tasks.size&&!frame)frame=requestAnimationFrame(tick);}
// Called after React commits the actual typed glyphs. Keep the visible pointer
// on the insertion point, including at a newly wrapped line.
export function syncBuildInsertion(id:string){const w=workers.find(w=>w.task?.id===id&&w.phase==='typing');if(w?.task&&w.cursor&&!blocked()&&!scrolling(performance.now())){w.point=screenInsertion(w.task);render(w,w.task.lang);}}
function onScroll(){
 const y=window.scrollY,delta=Math.abs(y-scrollYBefore);if(delta<.5)return;
 const now=performance.now(),dt=Math.max(16,Math.min(160,now-scrollAt));
 scrollYBefore=y;scrollAt=now;
 if(blocked())return;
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
 window.addEventListener('scroll',onScroll,{passive:true,capture:true});window.addEventListener('resize',wake,{passive:true});document.addEventListener('visibilitychange',wake);void document.fonts.ready.then(wake);
}
function stop(){
 cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;resize?.disconnect();resize=null;media?.removeEventListener('change',wake);media=null;
 window.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',wake);document.removeEventListener('visibilitychange',wake);for(const w of workers)remove(w);
}
export function registerBuildTask(task:BuildTask){if(!tasks.size)start();tasks.add(task);wake();return()=>{tasks.delete(task);if(!tasks.size)stop();else wake();};}
