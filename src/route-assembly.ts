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
  const atomic=node.matches('.name-block,.record,.publication,.post-row,.section-heading,.chat-toolbar,.search-line,.shared-prompt-row,.scene-bar,.pool-score,.scene-controls,.scene-note,button,a,p,h1,h2,h3,pre,table,svg,canvas,img,iframe,li,blockquote');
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
export function assembleRoute(main:HTMLElement,direction:'in'|'out',done:()=>void){
 const units=collect(main),root=document.documentElement;
 let frame=0,ended=false;const start=performance.now(),span=direction==='in'?265:115,stagger=direction==='in'?100:42;
 const restore=()=>restoreUnits(units);
 const paint=(now:number)=>{
  const time=now-start;let remaining=false;
  for(const u of units){
   const from=u.start<0?(direction==='in'?0:1):u.start,to=direction==='in'?1:0;
   const delay=u.start<0?(direction==='in'?u.delay:(100-u.delay)*.42):0,progress=ease((time-delay)/Math.max(45,span*Math.abs(to-from))),open=from+(to-from)*progress;
   if(progress<1)remaining=true;
   paintUnit(u,open);
  }
  frameEvent();
  if(remaining&&time<span+stagger+32){frame=requestAnimationFrame(paint);return;}
  ended=true;if(direction==='in'){restore();delete root.dataset.routeTransition;}done();
 };
 root.dataset.routeTransition=direction;paint(start);
 return (retain=false)=>{if(!ended)cancelAnimationFrame(frame);if(!retain){restore();delete root.dataset.routeTransition;}};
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
