import {stepGravity,type Body} from './gravity-physics.js';
import {createRoot} from 'react-dom/client';
import {createElement} from 'react';
import {EightBall} from './eight-ball.js';
export type GravityMode='earth'|'moon'|'zero'|'reverse';
const selector='h1,h2,h3,h4,p,li,blockquote,pre,table,img,canvas,button,input,select,textarea,a,.record-number,.record-meta,.record-stack,.prompt,.current-role,.chat-toolbar-label,.rpg-speaker,.search-count,.byte-result';
const props=['font','font-family','font-size','font-weight','font-style','line-height','letter-spacing','color','background-color','border','border-radius','padding','text-decoration','text-align','white-space','overflow-wrap','word-break','object-fit','box-shadow','opacity'];
type Piece=Body&{el:HTMLElement};
export function startGravity(mode:GravityMode,reset:()=>void){
 const layer=document.createElement('div');layer.className='gravity-world';layer.setAttribute('aria-hidden','true');
 const pieces:Piece[]=[];
 const brand=document.querySelector<HTMLElement>('.brand');
 const ceiling=Math.max(0,(brand?.getBoundingClientRect().bottom??36)+6);
 const w=innerWidth,h=innerHeight;
 const selected=Array.from(document.querySelectorAll<HTMLElement>('main '+selector.split(',').join(',main ')+',.site-header nav a,.preferences button,.site-footer '+selector.split(',').join(',.site-footer ')));
 const visible=selected.filter(el=>{
  if(el.closest('[hidden],.sr-only,.build-ink,.build-cursor')||el===brand||(mode==='zero'&&el.closest('.ball-stage')))return false;
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>2&&r.height>2&&r.bottom>0&&r.top<h&&r.right>0&&r.left<w&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>0;
 });
 const set=new Set(visible);
 for(const original of visible){
  if(pieces.length>=160)break;
  let ancestor=original.parentElement,covered=false;while(ancestor){if(set.has(ancestor)){covered=true;break;}ancestor=ancestor.parentElement;}if(covered)continue;
  let r=original.getBoundingClientRect();
  const computed=getComputedStyle(original);
  const isCanvas=original instanceof HTMLCanvasElement,isImage=original instanceof HTMLImageElement;
  const control=original.matches('button,input,select,textarea,pre,table')||isCanvas||isImage;
  if(!control){const range=document.createRange();range.selectNodeContents(original);const textRect=range.getBoundingClientRect();if(textRect.width>2&&textRect.height>2)r=textRect;}
  const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(w,r.right),bottom=Math.min(h,r.bottom);
  const width=right-left,height=bottom-top;if(width<3||height<3)continue;
  const el=document.createElement('div');el.className='gravity-piece';
  for(const key of props)el.style.setProperty(key,computed.getPropertyValue(key));
  Object.assign(el.style,{width:width+'px',height:height+'px',margin:'0',boxSizing:'border-box',overflow:'hidden',position:'absolute',left:'0',top:'0',pointerEvents:'auto'});
  if(isCanvas){const c=document.createElement('canvas');c.width=original.width;c.height=original.height;c.getContext('2d')?.drawImage(original,0,0);c.style.cssText='width:100%;height:100%;display:block';el.append(c);}
  else if(isImage){const image=original.cloneNode(false) as HTMLImageElement;image.removeAttribute('id');image.style.cssText='width:100%;height:100%;object-fit:cover;display:block';el.append(image);}
  else if(original instanceof HTMLInputElement||original instanceof HTMLTextAreaElement)el.textContent=original.value||original.placeholder;
  else if(original instanceof HTMLSelectElement)el.textContent=original.selectedOptions[0]?.textContent??'';
  else el.textContent=original.innerText||original.textContent;
  const p:Piece={el,x:left,y:top,w:width,h:height,vx:Math.sin(pieces.length*2.4)*22,vy:mode==='zero'?Math.cos(pieces.length*1.7)*32:0};
  el.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';layer.append(el);pieces.push(p);
 }
 if(!pieces.length&&mode!=='zero')return ()=>{};
 document.body.append(layer);document.documentElement.dataset.gravity=mode;
 let orbitRoot:ReturnType<typeof createRoot>|null=null;
 if(mode==='zero'){const holder=document.createElement('div');holder.className='gravity-orbit';layer.append(holder);orbitRoot=createRoot(holder);orbitRoot.render(createElement(EightBall,{lang:document.documentElement.lang.startsWith('zh')?'zh':'en',orbital:true}));}
 let frame=0,last=0,acc=0,drag:{p:Piece;id:number;dx:number;dy:number;x:number;y:number;t:number}|null=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const g=mode==='moon'?260:mode==='zero'?0:mode==='reverse'?-1500:1500;
 const draw=()=>{for(const p of pieces)p.el.style.transform='translate3d('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px,0)';};
 if(reduced&&g){for(let i=0;i<300;i++)stepGravity(pieces,w,h,1/120,g,ceiling);draw();}
 function tick(now:number){const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;while(acc>=1/120){stepGravity(pieces,w,h,1/120,g,ceiling);acc-=1/120;}draw();frame=requestAnimationFrame(tick);}
 frame=requestAnimationFrame(tick);
 const down=(e:PointerEvent)=>{if(drag||e.button!==0)return;const p=pieces.find(v=>v.el===e.target||v.el.contains(e.target as Node));if(!p)return;e.preventDefault();p.held=true;p.vx=0;p.vy=0;drag={p,id:e.pointerId,dx:e.clientX-p.x,dy:e.clientY-p.y,x:e.clientX,y:e.clientY,t:performance.now()};layer.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;const {p}=drag,now=performance.now(),dt=Math.max(.008,(now-drag.t)/1000);p.x=Math.max(0,Math.min(w-p.w,e.clientX-drag.dx));p.y=Math.max(ceiling,Math.min(h-p.h,e.clientY-drag.dy));p.vx=Math.max(-1800,Math.min(1800,(e.clientX-drag.x)/dt));p.vy=Math.max(-1800,Math.min(1800,(e.clientY-drag.y)/dt));drag.x=e.clientX;drag.y=e.clientY;drag.t=now;};
 const up=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;drag.p.held=false;if(performance.now()-drag.t>100||e.type==='pointercancel'){drag.p.vx=0;drag.p.vy=0;}drag=null;};
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();reset();}};
 layer.addEventListener('pointerdown',down);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',up);layer.addEventListener('lostpointercapture',up);window.addEventListener('keydown',key,true);window.addEventListener('resize',reset);window.addEventListener('hashchange',reset);
 return()=>{cancelAnimationFrame(frame);orbitRoot?.unmount();layer.remove();delete document.documentElement.dataset.gravity;window.removeEventListener('keydown',key,true);window.removeEventListener('resize',reset);window.removeEventListener('hashchange',reset);};
}
