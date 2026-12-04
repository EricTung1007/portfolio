import {borrowRouteBuilders,finishAssembledText,type Agent,type BuilderPoint} from './build-agents.js';
// Reveal real terminal blocks, not a screenshot, duplicated page or opacity fade.
// Keep final layout reserved: the shared ball, header and prompt never move.
type Unit={node:HTMLElement;right:number;bottom:number;delay:number;prior:string;start:number};
const originalClip=new WeakMap<HTMLElement,string>();
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const frameEvent=()=>window.dispatchEvent(new Event('portfolio-route-frame'));
function collect(main:HTMLElement,top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0):Unit[]{
 const out:Unit[]=[],bottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:innerHeight;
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
function paintUnit(u:Unit,open:number){const right=u.right*(1-open),bottom=u.bottom*(1-open);u.node.style.clipPath='inset(0px '+right+'px '+bottom+'px 0px)';u.node.dataset.routeCut=right.toFixed(2)+','+bottom.toFixed(2);}
function restoreUnits(units:Unit[]){for(const u of units){u.node.style.clipPath=u.prior;delete u.node.dataset.routeCut;originalClip.delete(u.node);}frameEvent();}
/** The visible route material is carried in four parallel groups. Each
 * original node is temporarily lifted into viewport coordinates; an empty
 * layout reservation keeps the scroll pane and neighboring elements stable. */
type Carry={node:HTMLElement;owner:Agent;rect:DOMRect;placeholder:HTMLElement;style:string|null;inert:boolean;delta:BuilderPoint};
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
const mix=(a:BuilderPoint,b:BuilderPoint,t:number):BuilderPoint=>({x:a.x+(b.x-a.x)*ease(t),y:a.y+(b.y-a.y)*ease(t)});
const gap=(a:BuilderPoint,b:BuilderPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const add=(a:BuilderPoint,b:BuilderPoint)=>({x:a.x+b.x,y:a.y+b.y});
function bounds(nodes:Carry[]){
 return {left:Math.min(...nodes.map(n=>n.rect.left)),right:Math.max(...nodes.map(n=>n.rect.right)),top:Math.min(...nodes.map(n=>n.rect.top)),bottom:Math.max(...nodes.map(n=>n.rect.bottom))};
}
function outside(agent:Agent,box:ReturnType<typeof bounds>):BuilderPoint{
 const v=viewport(),margin=150;
 if(agent==='profile')return {x:v.left-box.right-margin,y:0};
 if(agent==='eng')return {x:v.left+v.width-box.left+margin,y:0};
 if(agent==='care')return {x:0,y:v.top+v.height-box.top+margin};
 return {x:0,y:v.top-box.bottom-margin};
}
function grip(agent:Agent,box:ReturnType<typeof bounds>):BuilderPoint{
 const v=viewport(),top=Math.max(v.top,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0);
 const x=agent==='profile'?box.left:agent==='eng'?box.right:box.left+Math.min(42,(box.right-box.left)/2);
 const y=agent==='research'?box.top:agent==='care'?box.bottom:box.top+Math.min(18,(box.bottom-box.top)/2);
 return {x:Math.max(v.left+2,Math.min(v.left+v.width-14,x)),y:Math.max(top+3,Math.min(v.top+v.height-22,y))};
}
function shift(c:Carry,delta:BuilderPoint){
 c.delta=delta;c.node.style.translate=delta.x+'px '+delta.y+'px';
 c.node.dataset.routeCarry=delta.x.toFixed(2)+','+delta.y.toFixed(2);
}
function lift(main:HTMLElement,direction:'in'|'out'):Carry[]{
 const existing=carried.get(main);if(existing)return existing;
 const units=collect(main);
 // Collect all geometry before changing layout. A partially visible scroll
 // item retains its visible slice while being carried beyond the screen.
 const measured=units.map(u=>{
  const node=u.node,rect=node.getBoundingClientRect(),s=getComputedStyle(node);
  const v=viewport();let l=v.left,t=Math.max(v.top,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0),r=v.left+v.width,b=v.top+v.height;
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
  records.push({node,owner:m.owner,rect,placeholder,style:m.style,inert:m.inert,delta:{x:0,y:0}});
  originalClip.delete(node);
 }
 carried.set(main,records);
 if(direction==='in')for(const agent of roles){const group=records.filter(c=>c.owner===agent);if(group.length){const delta=outside(agent,bounds(group));group.forEach(c=>shift(c,delta));}}
 else for(const c of records)shift(c,{x:0,y:0});
 return records;
}
function unlift(main:HTMLElement,records:Carry[]){
 for(const c of records){
  if(c.style===null)c.node.removeAttribute('style');else c.node.setAttribute('style',c.style);
  c.node.inert=c.inert;c.placeholder.remove();delete c.node.dataset.routeCarry;delete c.node.dataset.routeCarryClip;delete c.node.dataset.routeOwner;
 }
 carried.delete(main);frameEvent();
}
export function assembleRoute(main:HTMLElement,direction:'in'|'out',done:()=>void){
 const root=document.documentElement,builders=borrowRouteBuilders(direction);
 root.dataset.routeTransition=direction;
 const records=lift(main,direction),start=performance.now();let frame=0,ended=false,released=false;
 const lanes=roles.map(agent=>{
  const group=records.filter(c=>c.owner===agent),cursor=builders.position(agent);
  if(!group.length)return {agent,group,cursor,anchor:cursor,from:{x:0,y:0},to:{x:0,y:0},travel:0,haul:0};
  const box=bounds(group),anchor=grip(agent,box),from={...group[0].delta},to=direction==='out'?outside(agent,box):{x:0,y:0};
  const travel=Math.max(45,Math.min(150,gap(cursor,add(anchor,from))*.20)),haul=Math.max(180,Math.min(360,gap(from,to)*.28));
  return {agent,group,cursor,anchor,from,to,travel,haul};
 });
 const span=Math.max(0,...lanes.map(l=>l.travel+l.haul));
 const release=()=>{if(!released){released=true;builders.release();}};
 const paint=(now:number)=>{
  const elapsed=now-start;
  for(const l of lanes){
   if(!l.group.length){builders.move(l.agent,mix(l.cursor,builders.dock(l.agent),clamp(elapsed/230)),'return');continue;}
   if(elapsed<l.travel){builders.move(l.agent,mix(l.cursor,add(l.anchor,l.from),elapsed/l.travel),'travel');continue;}
   const delta=mix(l.from,l.to,clamp((elapsed-l.travel)/l.haul));
   l.group.forEach(c=>shift(c,delta));
   builders.move(l.agent,add(l.anchor,delta),'carry');
  }
  frameEvent();
  if(elapsed<span){frame=requestAnimationFrame(paint);return;}
  ended=true;if(direction==='in'){unlift(main,records);release();delete root.dataset.routeTransition;}done();
 };
 frameEvent();frame=requestAnimationFrame(paint);
 return (retain=false)=>{if(!ended)cancelAnimationFrame(frame);release();if(!retain){unlift(main,records);delete root.dataset.routeTransition;}};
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
