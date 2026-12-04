// Reveal real terminal blocks, not a screenshot, duplicated page or opacity fade.
// Keep final layout reserved: the shared ball, header and prompt never move.
type Unit={node:HTMLElement;right:number;bottom:number;delay:number;prior:string;start:number};
const originalClip=new WeakMap<HTMLElement,string>();
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const frameEvent=()=>window.dispatchEvent(new Event('portfolio-route-frame'));
function collect(main:HTMLElement):Unit[]{
 const out:Unit[]=[],top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0,bottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:innerHeight;
 const unit=(node:HTMLElement)=>{
  if(node.hidden||node.matches('.ball-slot,.sr-only,[aria-hidden=true]')||node.closest('[hidden]'))return;
  const r=node.getBoundingClientRect(),style=getComputedStyle(node);
  if(r.width<1||r.height<1||r.bottom<=top||r.top>=bottom||style.visibility!=='visible'||style.display==='none')return;
  const children=Array.from(node.children).filter((n):n is HTMLElement=>n instanceof HTMLElement);
  // A row or identity block is one material unit. Tall containers are
  // traversed to their actual visible records, not animated as a huge sheet.
  const atomic=node.matches('.name-block,.record,.publication,.post-row,.section-heading,.chat-toolbar,.search-line,button,a,p,h1,h2,h3,pre,table,svg,canvas,img,iframe,li,blockquote');
  if(children.length&&!atomic&&(node===main||r.height>80||node.matches('.intro-copy,.ai-chat,.ai-guide,.chat-scroll,.article-body,#chat-settings'))){children.forEach(unit);return;}
  if(node===main&&!children.length)return;
  const horizontal=r.height<=52;
  const right=horizontal?r.width:0,lower=horizontal?0:Math.max(1,r.bottom-Math.max(top,r.top));
  const cut=node.dataset.routeCut?.split(',').map(Number);
  const start=cut?clamp(1-(right?cut[0]/right:cut[1]/lower)):-1;
  const prior=originalClip.get(node)??node.style.clipPath;
  originalClip.set(node,prior);
  out.push({node,right,bottom:lower,delay:0,prior,start});
 };
 unit(main);out.sort((a,b)=>a.node.getBoundingClientRect().top-b.node.getBoundingClientRect().top||a.node.getBoundingClientRect().left-b.node.getBoundingClientRect().left);
 out.forEach((u,i)=>u.delay=Math.min(100,i*14));return out;
}
export function assembleRoute(main:HTMLElement,direction:'in'|'out',done:()=>void){
 const units=collect(main),root=document.documentElement;
 let frame=0,ended=false;const start=performance.now(),span=direction==='in'?265:115,stagger=direction==='in'?100:42;
 const restore=()=>{for(const u of units){u.node.style.clipPath=u.prior;delete u.node.dataset.routeCut;originalClip.delete(u.node);}frameEvent();};
 const paint=(now:number)=>{
  const time=now-start;let remaining=false;
  for(const u of units){
   const from=u.start<0?(direction==='in'?0:1):u.start,to=direction==='in'?1:0;
   const delay=u.start<0?(direction==='in'?u.delay:(100-u.delay)*.42):0,progress=ease((time-delay)/Math.max(45,span*Math.abs(to-from))),open=from+(to-from)*progress;
   if(progress<1)remaining=true;
   const right=u.right*(1-open),bottom=u.bottom*(1-open);
   u.node.style.clipPath='inset(0px '+right+'px '+bottom+'px 0px)';
   u.node.dataset.routeCut=right.toFixed(2)+','+bottom.toFixed(2);
  }
  frameEvent();
  if(remaining&&time<span+stagger+32){frame=requestAnimationFrame(paint);return;}
  ended=true;if(direction==='in'){restore();delete root.dataset.routeTransition;}done();
 };
 root.dataset.routeTransition=direction;paint(start);
 return (retain=false)=>{if(!ended)cancelAnimationFrame(frame);if(!retain){restore();delete root.dataset.routeTransition;}};
}
