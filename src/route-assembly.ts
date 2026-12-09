import {borrowRouteBuilders,finishAssembledText,type Agent,type BuilderPoint} from './build-agents.js';
// Reveal real terminal blocks, not a screenshot, duplicated page or opacity fade.
// Keep final layout reserved: the shared ball, header and prompt never move.
type Unit={node:HTMLElement;right:number;bottom:number;delay:number;prior:string;start:number};
const originalClip=new WeakMap<HTMLElement,string>();
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
import {usableBottom} from './usable-viewport.js';
const frameEvent=()=>window.dispatchEvent(new Event('portfolio-route-frame'));
function collect(main:HTMLElement,top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0):Unit[]{
 const out:Unit[]=[],bottom=usableBottom();
 const unit=(node:HTMLElement)=>{
  if(node.hidden||node.matches('.ball-slot,.sr-only,[aria-hidden=true]')||node.closest('[hidden]'))return;
  const r=node.getBoundingClientRect(),style=getComputedStyle(node);
  if(r.width<1||r.height<1||r.bottom<=top||r.top>=bottom||style.visibility!=='visible'||style.display==='none')return;
  const children=Array.from(node.children).filter((n):n is HTMLElement=>n instanceof HTMLElement);
  // A row or identity block is one material unit. Tall containers are
  // traversed to their actual visible records, not animated as a huge sheet.
  const atomic=node.matches('.name-block,.record,.publication,.post-row,.section-heading,.chat-toolbar,.search-line,.ai-heading,.local-ai-suggestions,.ai-guide-model,.local-transcript-host,.shared-prompt-row,.scene-bar,.pool-score,.scene-controls,.scene-note,button,a,p,h1,h2,h3,pre,table,svg,canvas,img,iframe,li,blockquote');
  if(children.length&&!atomic&&(node===main||r.height>80||node.matches('.intro-copy,.ai-chat,.ai-guide,.chat-scroll,.article-body,#chat-settings'))){children.forEach(unit);return;}
  if(node===main&&!children.length)return;
  const horizontal=r.height<=52;
  const right=horizontal?r.width:0,lower=horizontal?0:r.height;
  const cut=node.dataset.routeCut?.split(',').map(Number);
  const start=cut?clamp(1-(right?cut[0]/right:cut[1]/lower)):-1;
  const prior=originalClip.get(node)??node.style.clipPath;
  originalClip.set(node,prior);
  out.push({node,right,bottom:lower,delay:0,prior,start});
 };
 unit(main);out.sort((a,b)=>a.node.getBoundingClientRect().top-b.node.getBoundingClientRect().top||a.node.getBoundingClientRect().left-b.node.getBoundingClientRect().left);
 out.forEach((u,i)=>u.delay=Math.min(100,i*14));return out;
}
// A fully open unit is not clipped at all: inset(0) would still cut off a focus ring and the outer half-pixel of a border.
function paintUnit(u:Unit,open:number){const right=u.right*(1-open),bottom=u.bottom*(1-open);u.node.style.clipPath=right===0&&bottom===0?u.prior:'inset(0px '+right+'px '+bottom+'px 0px)';u.node.dataset.routeCut=right.toFixed(2)+','+bottom.toFixed(2);}
function restoreUnits(units:Unit[]){for(const u of units){u.node.style.clipPath=u.prior;delete u.node.dataset.routeCut;originalClip.delete(u.node);}frameEvent();}
/** Page changes are typed, not slid. The outgoing page is backspaced by the four
 * cursors (each splits into hands when it has several blocks); the incoming page is
 * typed out by the same hands. Blocks without text (portrait, ball slot art) are erased
 * the same way, as a sweep from the end. Layout is frozen first, so nothing reflows. */
// A band is a row of the block, [top,bottom) in px, shown from its left edge to x.
type Band={top:number;bottom:number;x:number};
type Run={nodes:Text[];full:string[][];owners:(HTMLElement|null)[];total:number;ranges:Range[];cursor:{node:Text;offset:number}|null;hidden:Set<HTMLElement>;ends:Band[];starts:number[];gaps:number[];units:number;gap:{i:number;f:number}|null;first:number;last:number;tail:number;typed:number};
type Carry={node:HTMLElement;owner:Agent;rect:DOMRect;placeholder:HTMLElement;style:string|null;inert:boolean;cut:number[];run:Run|null;p:number;edge:BuilderPoint|null};
const carried=new WeakMap<HTMLElement,Carry[]>();
const roles:Agent[]=['profile','eng','care','research'];
function owner(node:HTMLElement,main:HTMLElement):Agent{
 if(main.matches('.ai-page')){
  return node.closest('.ai-heading,.local-ai-suggestions,.local-transcript-host,.rpg-stamp-row')||node.matches('.ai-session-caption')?'profile':'eng';
 }
 if(main.matches('.home')){
  if(node.closest('#projects')||node.matches('.intro-description')||node.querySelector('.build-eng'))return 'eng';
  if(node.closest('#experience'))return 'care';
  if(node.closest('#research'))return 'research';
  return 'profile';
 }
 if(main.matches('.writing')){
  if(node.closest('.search-line,pre,table,code,.article-tools,.sources')||node.matches('a.prompt'))return 'eng';
  if(node.closest('.post-row,.article-body')||node.matches('.post-row,.search-empty'))return 'research';
 }
 return 'profile';
}
const viewport=()=>{const v=window.visualViewport;return {left:v?.offsetLeft??0,top:v?.offsetTop??0,width:v?.width??innerWidth,height:v?.height??innerHeight};};
// Erased text keeps its place and size: the characters are only made transparent
// (CSS Custom Highlight), so no box ever reflows or shrinks while a cursor works.
// Browsers without the API fall back to truncating the text nodes.
const erased=typeof Highlight!=='undefined'&&typeof CSS!=='undefined'&&'highlights' in CSS?new Highlight():null;
if(erased)CSS.highlights.set('route-erased',erased);
const segment=(t:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(t),s=>s.segment):Array.from(t);
const lastRect=(list:DOMRectList,fallback:DOMRect)=>list.length?list[list.length-1]:fallback;
const truncated=new WeakMap<Text,string>();
function textRun(node:HTMLElement,rect:DOMRect):Run|null{
 const nodes:Text[]=[],walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode()){const t=n as Text;if(!t.data.trim()||t.parentElement?.closest('.build-ink,script,style'))continue;nodes.push(t);}
 if(!nodes.length)return null;
 const full=nodes.map(t=>segment(t.data));
 // A button or link whose text is gone must disappear with it, never stand empty.
 const owners=nodes.map(t=>{const o=t.parentElement?.closest<HTMLElement>('button,a,[role=button],.rpg-stamp');return o&&o!==node&&node.contains(o)?o:null;});
 // Where each text node ends. A finished node also owns the end of the boxes it
 // closes (padding, border, a "]" pseudo bracket), so they arrive with its last letter.
 const range=document.createRange();
 const ends=nodes.map((t,i)=>{
  range.selectNodeContents(t);const r=lastRect(range.getClientRects(),range.getBoundingClientRect());let x=r.right;
  for(let el=t.parentElement;el&&el!==node&&node.contains(el)&&!(nodes[i+1]&&el.contains(nodes[i+1]));el=el.parentElement){const e=lastRect(el.getClientRects(),el.getBoundingClientRect());if(e.bottom>r.top)x=Math.max(x,e.right);}
  return {top:r.top-rect.top,bottom:r.bottom-rect.top,x:x-rect.left};
 });
 const heads=nodes.map(t=>{range.selectNodeContents(t);return range.getClientRects()[0]??range.getBoundingClientRect();});
 const first=heads[0].top-rect.top,last=ends[ends.length-1].bottom,starts=heads.map(r=>r.left-rect.left);
 // Non-text material between two words on one row (a search field, an icon) is swept
 // like letters at a steady pace, so the shell never jumps across it.
 const gaps=heads.map((r,i)=>i&&Math.abs(r.top-rect.top-ends[i-1].top)<2&&starts[i]-ends[i-1].x>16?Math.round((starts[i]-ends[i-1].x)/8):0);
 // Space after the last letter (an input, a wide box) closes as a short sweep, not a pop.
 const gap=rect.width-ends[ends.length-1].x,tail=gap>24?Math.min(.25,gap/rect.width*.4):0;
 const total=full.reduce((s,f)=>s+f.length,0);
 return {nodes,full,owners,total,ranges:[],cursor:null,hidden:new Set(),ends,starts,gaps,units:total+gaps.reduce((s,g)=>s+g,0),gap:null,first,last,tail,typed:-1};
}
/** Typed units (letters plus swept gaps) to letters, noting a gap being crossed. */
function typeUnits(run:Run,u:number){
 let chars=0;run.gap=null;
 for(let i=0;i<run.nodes.length;i++){
  const g=run.gaps[i];if(u<g){if(u>0)run.gap={i,f:u/g};break;}u-=g;
  const n=run.full[i].length;if(u<=n){chars+=u;break;}chars+=n;u-=n;
 }
 setText(run,chars);
}
/** Rows of the block that may be painted: everything up to the typed text, no further.
 * Decorations (borders, backgrounds, pseudo brackets, markers) are clipped with it. */
function bands(c:Carry,run:Run):Band[]{
 const H=c.rect.height,fit=(b:Band):Band=>({top:b.top<=run.first+1?0:b.top,bottom:b.bottom>=run.last-1?H:b.bottom,x:b.x});
 const list:Band[]=[];
 let left=run.typed;
 run.nodes.forEach((t,i)=>{
  const n=run.full[i].length;if(left<=0)return;
  if(left>=n)list.push(fit(run.ends[i]));
  else if(run.cursor){
   const range=document.createRange();range.setStart(run.cursor.node,Math.min(run.cursor.offset,run.cursor.node.data.length));range.collapse(true);
   const r=lastRect(range.getClientRects(),range.getBoundingClientRect());
   list.push(fit({top:r.top-c.rect.top,bottom:r.bottom-c.rect.top,x:r.right-c.rect.left}));
  }
  left-=n;
 });
 const g=run.gap;if(g){const e=run.ends[g.i-1];list.push(fit({top:e.top,bottom:e.bottom,x:e.x+(run.starts[g.i]-e.x)*g.f}));}
 return list;
}
// A left-anchored outline: rows above every typed line are whole; the rest stop at x.
function outline(c:Carry,list:Band[]){
 const W=c.rect.width,H=c.rect.height,[t,r,b,l]=c.cut,X=(x:number)=>Math.max(l,Math.min(W-r,x)),Y=(y:number)=>Math.max(t,Math.min(H-b,y));
 const full=list.reduce((m,s)=>Math.max(m,s.top),0);
 const ys=[...new Set([full,...list.flatMap(s=>[s.top,s.bottom])].filter(y=>y>=full))].sort((a,b)=>a-b);
 const rows:Band[]=full>0?[{top:0,bottom:full,x:W}]:[];
 for(let i=0;i+1<ys.length;i++){const y0=ys[i],y1=ys[i+1];const x=list.reduce((m,s)=>s.top<=y0&&s.bottom>=y1?Math.max(m,s.x):m,0);if(x>0)rows.push({top:y0,bottom:y1,x});}
 c.node.dataset.routeBands=rows.map(s=>[s.top,s.bottom,s.x].map(v=>v.toFixed(1)).join(',')).join(';');
 if(!rows.length){c.node.style.clipPath='polygon(0px 0px,0px 0px,0px 0px)';return;}
 const pts=[[X(0),Y(rows[0].top)]];
 for(const s of rows)pts.push([X(s.x),Y(s.top)],[X(s.x),Y(s.bottom)]);
 pts.push([X(0),Y(rows[rows.length-1].bottom)]);
 c.node.style.clipPath='polygon('+pts.map(([x,y])=>x.toFixed(1)+'px '+y.toFixed(1)+'px').join(',')+')';
}
function setText(run:Run,n:number){
 let left=n;const shown=new Map<HTMLElement,boolean>();run.typed=n;
 for(const r of run.ranges)erased?.delete(r);run.ranges=[];run.cursor=null;
 run.nodes.forEach((t,i)=>{
  const f=run.full[i],take=Math.max(0,Math.min(f.length,left));left-=take;
  const keep=Math.min(t.data.length,take>=f.length?t.data.length:f.slice(0,take).join('').length),o=run.owners[i];
  if(o)shown.set(o,(shown.get(o)||false)||take>0);
  if(take>0)run.cursor={node:t,offset:keep};
  if(erased){
   if(take<f.length){const r=new Range();r.setStart(t,keep);r.setEnd(t,t.data.length);erased.add(r);run.ranges.push(r);}
  }else{const v=f.join('').slice(0,keep);if(t.data!==v)t.data=v;truncated.set(t,v);}
 });
 for(const [o,on] of shown){
  if(on&&run.hidden.delete(o))o.style.removeProperty('visibility');
  if(!on&&!run.hidden.has(o)){run.hidden.add(o);o.style.visibility='hidden';}
 }
}
function clearText(run:Run){
 for(const r of run.ranges)erased?.delete(r);run.ranges=[];
 // Put back only text this run cut short. A page change that reuses the node has already written its own words into it (article to article).
 run.nodes.forEach((t,i)=>{const v=run.full[i].join('');if(truncated.get(t)===t.data&&t.data!==v)t.data=v;truncated.delete(t);});
 for(const o of run.hidden)o.style.removeProperty('visibility');run.hidden.clear();
}
/** p: 0 = the block as designed, 1 = gone. The shell follows the text: it opens with
 * the first letter and closes with the last, never standing empty before or after. */
function erase(c:Carry,p:number){
 const W=c.rect.width,H=c.rect.height,run=c.run;c.edge=null;
 if(run){
  const q=1-p,s=run.tail,typed=s<1?clamp(q/(1-s)):1;
  typeUnits(run,Math.round(run.units*typed));
  const list=bands(c,run);
  if(run.gap){const b=list[list.length-1];c.edge={x:c.rect.left+b.x,y:c.rect.top+run.ends[run.gap.i-1].top};}
  if(q>=1)list.push({top:0,bottom:H,x:W});
  else if(typed>=1&&s>0){
   const e=list[list.length-1],x=e.x+(W-e.x)*clamp((q-(1-s))/s);
   list.push({top:e.top,bottom:e.bottom,x});c.edge={x:c.rect.left+x,y:c.rect.top+run.ends[run.ends.length-1].top};
  }
  outline(c,list);
 }else{const [,r,,l]=c.cut;outline(c,p<1?[{top:0,bottom:H,x:l+Math.max(0,W-l-r)*(1-p)}]:[]);}
 c.p=p;c.node.dataset.routeCarry=p.toFixed(3);
}
function insertion(c:Carry):BuilderPoint{
 const v=viewport(),top=Math.max(v.top,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)+3,pin=(x:number,y:number)=>({x:Math.max(v.left+2,Math.min(v.left+v.width-14,x)),y:Math.max(top,Math.min(Math.min(v.top+v.height,usableBottom())-24,y))});
 if(c.edge)return pin(c.edge.x,c.edge.y);
 if(c.run){
  const at=c.run.cursor;
  if(at){
   const range=document.createRange();range.setStart(at.node,Math.min(at.offset,at.node.data.length));range.collapse(true);
   const rects=range.getClientRects(),r=rects.length?rects[rects.length-1]:range.getBoundingClientRect();
   if(r.width||r.height)return pin(r.right||r.left,r.top);
  }
  // No letter is typed yet (or all are gone): the hand waits on the first letter, not at the far end of the block.
  else return pin(c.rect.left+c.run.starts[0],c.rect.top+c.run.first);
 }
 const [,r,,l]=c.cut,w=Math.max(0,c.rect.width-l-r),shell=c.run?(c.p>=1?1:0):c.p;
 return pin(c.rect.left+l+w*(1-shell),c.rect.top+Math.min(10,c.rect.height/2));
}
function lift(main:HTMLElement,direction:'in'|'out'):Carry[]{
 const existing=carried.get(main);if(existing)return existing;
 const units=collect(main);
 // Collect all geometry before changing layout. A partially visible scroll
 // item keeps its visible slice while it is erased or typed.
 const measured=units.map(u=>{
  const node=u.node,rect=node.getBoundingClientRect(),s=getComputedStyle(node);
  const v=viewport();let l=v.left,t=Math.max(v.top,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0),r=v.left+v.width,b=Math.min(v.top+v.height,usableBottom());
  for(let parent=node.parentElement;parent&&parent!==document.body;parent=parent.parentElement){
   const ps=getComputedStyle(parent),pr=parent.getBoundingClientRect();
   if(/auto|scroll|hidden|clip/.test(ps.overflowX)){l=Math.max(l,pr.left);r=Math.min(r,pr.right);}
   if(/auto|scroll|hidden|clip/.test(ps.overflowY)){t=Math.max(t,pr.top);b=Math.min(b,pr.bottom);}
  }
  const cut=[Math.max(0,t-rect.top),Math.max(0,rect.right-r),Math.max(0,rect.bottom-b),Math.max(0,l-rect.left)];
  const properties=['display','margin-top','margin-right','margin-bottom','margin-left','flex-grow','flex-shrink','flex-basis','grid-area','align-self','justify-self','order','vertical-align'];
  const values=properties.map(k=>[k,s.getPropertyValue(k)] as const);
  return {node,rect,cut,values,owner:owner(node,main),style:node.getAttribute('style'),inert:node.inert};
 });
 if(direction==='in')finishAssembledText(units.map(u=>u.node));
 const records:Carry[]=[];
 for(const m of measured){
  const {node,rect,cut,values}=m;
  // The reservation is only empty geometry, never a duplicate of the content.
  const placeholder=document.createElement('span');placeholder.dataset.routeReservation='true';placeholder.setAttribute('aria-hidden','true');placeholder.inert=true;
  for(const [k,v] of values)placeholder.style.setProperty(k,v);
  if(placeholder.style.display==='inline')placeholder.style.display='inline-block';
  Object.assign(placeholder.style,{width:rect.width+'px',height:rect.height+'px',boxSizing:'border-box',visibility:'hidden',pointerEvents:'none'});
  node.before(placeholder);
  Object.assign(node.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',right:'auto',bottom:'auto',width:rect.width+'px',height:rect.height+'px',minWidth:'0',maxWidth:'none',minHeight:'0',maxHeight:'none',boxSizing:'border-box',margin:'0',transition:'none',animation:'none',zIndex:'2'});
  node.style.clipPath='inset('+cut.map(x=>x+'px').join(' ')+')';node.dataset.routeCarryClip=cut.join(',');
  node.dataset.routeOwner=m.owner;node.inert=true;
  records.push({node,owner:m.owner,rect,placeholder,style:m.style,inert:m.inert,cut,run:textRun(node,rect),p:0,edge:null});
  originalClip.delete(node);
 }
 carried.set(main,records);
 if(direction==='in')for(const c of records)erase(c,1);
 return records;
}
function unlift(main:HTMLElement,records:Carry[]){
 for(const c of records){
  if(c.style===null)c.node.removeAttribute('style');else c.node.setAttribute('style',c.style);
  if(c.run)clearText(c.run);
  c.node.inert=c.inert;c.placeholder.remove();delete c.node.dataset.routeCarry;delete c.node.dataset.routeCarryClip;delete c.node.dataset.routeOwner;delete c.node.dataset.routeBands;
 }
 carried.delete(main);document.documentElement.style.removeProperty('--route-open');frameEvent();
}

const HANDS=3,LEAD=60,STAGGER=24,SEEK=55,BUDGET=520,MERGE=110;
type Slot={c:Carry;p0:number;start:number;end:number;last:BuilderPoint|null};
type Hand={agent:Agent;slots:Slot[];el:HTMLElement|null;start:BuilderPoint;pos:BuilderPoint;vx:number;vy:number;at:number;gone:boolean;leg:number;origin:BuilderPoint;t0:number};
const smooth=(a:BuilderPoint,b:BuilderPoint,t:number)=>{const e=ease(t);return {x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e};};
function handLayer(){const layer=document.createElement('div');layer.className='builder-layer route-hands';layer.setAttribute('aria-hidden','true');document.body.append(layer);return layer;}
function handCursor(layer:HTMLElement,agent:Agent){
 const c=document.createElement('span');c.className='build-cursor build-agent-cursor route-hand build-'+agent;c.dataset.agent=agent;c.dataset.flip='false';
 // Constant, authored markup; no user input enters innerHTML.
 c.innerHTML='<i></i><svg viewBox="0 0 16 20" width="13" height="16"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" fill="currentColor" stroke="var(--paper)" stroke-width="1"/></svg>';
 layer.append(c);return c;
}
const setOpen=(v:number)=>document.documentElement.style.setProperty('--route-open',v.toFixed(3));
/** Page-change turn of the shared ball, in revolutions about its vertical axis. It is
 * only added to the drawn pose, never stored, and always ends on a whole turn, so the
 * ball lands exactly where it started. "out" drives the first half, "in" the second.
 * The turn is a function of the clock, not of whoever painted last: the ball reads it
 * at its own frame, so a late or doubled frame never makes the turn lurch. Between the
 * two halves (the new page is being committed) the turn goes on at the same rate; it
 * never waits for the page, so there is no stop and no restart in the middle. */
type Clock={t0:number;dur:number;p0:number;p1:number;open:boolean};
const spin={from:0,to:0,p:1,angle:0,handoff:false,lean:1,clock:null as Clock|null};
const HOLD=.86; // the turn may run on this far while a page commits; the last stretch always belongs to "in"
/** The turn's speed profile: a soft start, a quick swing while the old page is taken apart,
 * then a long settle while the new page is typed in. `lean` is how hard the swing is: a hop to the
 * next page swings gently, a jump across the site swings harder. One curve spans both halves, so the
 * speed is continuous where the page changes hands. Speed at the peak is about 1.5x to 1.9x the mean. */
export const spinCurve=(p:number,lean=1)=>{const t=Math.max(0,Math.min(1,p)),u=1-(1-t)**(1+.3*lean);return u*u*(3-2*u);};
function spinProgress(now:number,run:boolean){
 const c=spin.clock;if(!c)return spin.p;
 const f=Math.max(-.2,(now-c.t0)/c.dur); // a frame stamped just before the clock was set carries on the old rate, not a step
 return f<=1?c.p0+(c.p1-c.p0)*f:c.open&&run?Math.max(c.p1,Math.min(HOLD,c.p1+(c.p1-c.p0)*(f-1))):c.p1;
}
export function routeSpinTarget(now=performance.now()){const v=spin.from+(spin.to-spin.from)*spinCurve(spinProgress(now,!!document.documentElement.dataset.routeTransition),spin.lean);return document.documentElement.dataset.routeTransition?v:Math.round(v);}
export function setRouteSpinAngle(angle:number){spin.angle=angle;}
export const routeSpinAngle=()=>spin.angle;
function aimSpin(direction:'in'|'out',turn:number,now:number,lean:number){
 const half=direction==='in'&&spin.handoff;spin.handoff=false;
 // Retarget from the turn on screen; an interrupted spin carries on, never jumps.
 if(!half){spin.from=spin.angle;spin.to=Math.round(spin.angle)+(direction==='out'?turn:0);if(direction==='out')spin.lean=lean;return direction==='out'?[0,.5]:[0,1];}
 // The second half starts where the first half's clock has got to, not at its nominal half.
 return [Math.max(.5,Math.min(HOLD,spinProgress(now,true))),1];
}
export function assembleRoute(main:HTMLElement,direction:'in'|'out',done:()=>void,turn=0,lean=1){
 const root=document.documentElement,builders=borrowRouteBuilders(direction);
 root.dataset.routeTransition=direction;
 const records=lift(main,direction),start=performance.now();
 const [spin0,spin1]=aimSpin(direction,turn,start,lean);let frame=0,ended=false,released=false;
 const layer=handLayer(),hands:Hand[]=[],lanes=roles.map(agent=>({agent,cursor:builders.position(agent),group:records.filter(c=>c.owner===agent)}));
 let span=0;
 for(const lane of lanes){
  if(!lane.group.length){continue;}
  const count=Math.min(HANDS,lane.group.length),loads=Array<number>(count).fill(0),queues:{c:Carry;w:number;p0:number}[][]=Array.from({length:count},()=>[]);
  // Neighbouring blocks go to the same hand (short moves), split by weight (characters to move).
  const items=lane.group.map(c=>{const p0=c.p,left=direction==='out'?1-p0:p0;return {c,p0,w:Math.max(10,c.run?.units??0)*Math.max(.15,left)};});
  const sum=items.reduce((n,i)=>n+i.w,0);let acc=0;
  for(const item of items){const k=Math.min(count-1,Math.floor((acc+item.w/2)/sum*count));acc+=item.w;loads[k]+=item.w;queues[k].push(item);}
  const longest=Math.max(...queues.map(q=>q.length)),fit=Math.min(1,(BUDGET*1.5-LEAD)/(longest*(50+SEEK))),seek=SEEK*fit,floor=50*fit,mpc=Math.max(.2,Math.min(8,(BUDGET-LEAD-longest*seek)/Math.max(1,Math.max(...loads))));
  queues.forEach((q,k)=>{
   let t=LEAD+k*STAGGER;const slots:Slot[]=[];
   for(const item of q){const dur=Math.max(floor,item.w*mpc);slots.push({c:item.c,p0:item.p0,start:t,end:t+dur,last:null});t+=dur+seek;span=Math.max(span,t-seek);}
   hands.push({agent:lane.agent,slots,el:k?handCursor(layer,lane.agent):null,start:lane.cursor,pos:{...lane.cursor},vx:0,vy:0,at:0,gone:false,leg:-1,origin:lane.cursor,t0:0});
  });
 }
 // A full turn must not inherit a very short page's text-assembly duration.
 span=Math.max(span,Math.abs(spin.to-spin.from)*Math.abs(spin1-spin0)*1400);
 spin.p=spin0;spin.clock={t0:start,dur:Math.max(1,span),p0:spin0,p1:spin1,open:direction==='out'};
 const everySlot=hands.flatMap(h=>h.slots);
 const progress=(s:Slot,t:number)=>{const x=clamp((t-s.start)/Math.max(1,s.end-s.start));return direction==='out'?s.p0+(1-s.p0)*x:s.p0*(1-x);};
 // Where a hand is. While it writes, it sits on the insertion point of its row, exactly: the
 // typed edge is the clock, and a spring cannot follow an edge that sweeps a short phone row in a
 // few frames (it hangs in the middle of the row and the text runs ahead of its hand). Between two
 // blocks it flies on a fixed schedule that ends on the first letter of the next one, so it never
 // arrives late. Only a finished hand, with nothing left to write, glides home on a spring.
 const wanted=(h:Hand,t:number):{point:BuilderPoint;typing:boolean;home:boolean;spring:boolean}=>{
  for(const [k,s] of h.slots.entries()){
   if(t>s.end)continue;
   const point=insertion(s.c);
   if(t>=s.start)return {point,typing:true,home:false,spring:false};
   if(h.leg!==k){h.leg=k;h.origin={...h.pos};h.t0=Math.min(s.start,Math.max(t,k?h.slots[k-1].end:0));}
   return {point:smooth(h.origin,point,(t-h.t0)/Math.max(1,s.start-h.t0)),typing:false,home:false,spring:false};
  }
  return {point:h.el?builders.position(h.agent):builders.dock(h.agent),typing:false,home:true,spring:true};
 };
 // How far the page has left the ball's window: 0 intact, 1 fully erased.
 const openness=()=>records.length?records.reduce((sum,c)=>sum+c.p,0)/records.length:direction==='out'?1:0;
 const release=()=>{if(!released){released=true;builders.release();}};
 const retire=()=>{
  // Hands regroup into the lead cursor, then disappear: one crew, one name.
  const from=hands.map(h=>h.el?{el:h.el,x:parseFloat(h.el.style.left)||0,y:parseFloat(h.el.style.top)||0,agent:h.agent}:null).filter((v):v is NonNullable<typeof v>=>!!v);
  if(!from.length){layer.remove();return;}
  const t0=performance.now(),run=(now:number)=>{
   const q=clamp((now-t0)/MERGE);
   for(const f of from){const lead=builders.position(f.agent);f.el.style.left=f.x+(lead.x-f.x)*ease(q)+'px';f.el.style.top=f.y+(lead.y-f.y)*ease(q)+'px';f.el.style.opacity=String(1-ease(q));}
   if(q<1)requestAnimationFrame(run);else layer.remove();
  };requestAnimationFrame(run);
 };
 const paint=(now:number)=>{
  const elapsed=now-start;
  for(const l of lanes)if(!l.group.length)builders.move(l.agent,smooth(l.cursor,builders.dock(l.agent),elapsed/230),'return',false);
  for(const s of everySlot){const p=progress(s,elapsed);if(p!==s.c.p)erase(s.c,p);}
  for(const h of hands){
   if(h.gone)continue;
   const r=wanted(h,elapsed),dt=Math.min(64,Math.max(0,elapsed-h.at));h.at=elapsed;
   if(r.spring){
    // Critically damped spring: starts from rest (no first-frame jump), never overshoots, settles smoothly.
    const w0=14,steps=Math.max(1,Math.ceil(dt/8)),q=dt/1000/steps;
    for(let n=0;n<steps;n++){h.vx+=(w0*w0*(r.point.x-h.pos.x)-2*w0*h.vx)*q;h.vy+=(w0*w0*(r.point.y-h.pos.y)-2*w0*h.vy)*q;h.pos={x:h.pos.x+h.vx*q,y:h.pos.y+h.vy*q};}
   }else{h.vx=0;h.vy=0;h.pos={...r.point};}
   for(const s of h.slots)if(elapsed>=s.start&&elapsed<=s.end)s.last=h.pos;
   if(h.el){
    h.el.style.left=h.pos.x+'px';h.el.style.top=h.pos.y+'px';h.el.dataset.ride=String(r.typing);
    if(r.home&&Math.hypot(r.point.x-h.pos.x,r.point.y-h.pos.y)<3){h.gone=true;h.el.remove();}
   }else builders.move(h.agent,h.pos,r.typing?'carry':r.home?'return':'travel');
  }
  setOpen(openness());frameEvent();
  if(elapsed<span){frame=requestAnimationFrame(paint);return;}
  ended=true;retire();for(const s of everySlot)erase(s.c,direction==='out'?1:0);
  if(direction==='out')spin.handoff=true;
  if(direction==='in'){spin.p=spin1;spin.clock=null;unlift(main,records);release();delete root.dataset.routeTransition;}done();
 };
 // Hands start where the lead cursor is, so the split reads as one cursor opening into several.
 for(const h of hands)if(h.el){h.el.style.left=h.start.x+'px';h.el.style.top=h.start.y+'px';}
 setOpen(openness());frameEvent();frame=requestAnimationFrame(paint);
 return (retain=false)=>{if(!ended){cancelAnimationFrame(frame);retire();spin.p=spinProgress(performance.now(),true);spin.clock=null;}release();if(!retain){unlift(main,records);delete root.dataset.routeTransition;}};
}

/** Scene camera/physical progress is the clock. Fold actual foreground blocks,
 * then expose the actual scene controls. Use the same clipping/masking contract
 * as normal navigation and retain all shared DOM identities. */
export function captureSceneAssembly(scene:HTMLElement){
 const main=document.querySelector<HTMLElement>('main:not([hidden] main)');
 const page=[...(main?collect(main):[]),...Array.from(document.querySelectorAll<HTMLElement>('#root .site-header,#root .site-footer,#root .visit-memory,#root .blame-banner,#root .morse-readout')).flatMap(node=>collect(node,0))];
 const controls=Array.from(scene.querySelectorAll<HTMLElement>('.scene-bar,.pool-score,.scene-controls,.scene-note')).flatMap(node=>collect(node,0));
 const controlGroups=Array.from(scene.querySelectorAll<HTMLElement>('.pool-score,.scene-controls,.scene-note'));
 const inert=controlGroups.map(n=>n.inert);
 let lastPage=-1,lastControls=-1;
 const update=(pageOpen:number,controlsOpen:number)=>{
  const a=clamp(pageOpen),b=clamp(controlsOpen);
  if(a===lastPage&&b===lastControls)return;
  lastPage=a;lastControls=b;
  for(const u of page)paintUnit(u,a);
  for(const u of controls)paintUnit(u,u.node.matches('.scene-bar')?Math.max(b,1-a):b);
  controlGroups.forEach((n,i)=>{n.inert=inert[i]||b<.999;});
  scene.dataset.pageOpen=a.toFixed(4);scene.dataset.controlsOpen=b.toFixed(4);
  frameEvent();
 };
 const restore=()=>{restoreUnits([...page,...controls]);controlGroups.forEach((n,i)=>{n.inert=inert[i];});delete scene.dataset.pageOpen;delete scene.dataset.controlsOpen;};
 return {update,restore};
}
