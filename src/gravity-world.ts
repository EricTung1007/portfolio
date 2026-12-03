import {stepGravity,type Body} from './gravity-physics.js';
import {createRoot} from 'react-dom/client';
import {createElement} from 'react';
import {EightBall} from './eight-ball.js';
export type GravityMode='earth'|'moon'|'zero'|'reverse';
const selector='h1,h2,h3,h4,p,li,blockquote,pre,table,img,canvas,button,input,select,textarea,a,.record-number,.record-meta,.record-stack,.prompt,.current-role,.chat-toolbar-label,.rpg-speaker,.search-count,.byte-result';
const props=['font','font-family','font-size','font-weight','font-style','line-height','letter-spacing','color','background-color','border','border-radius','padding','text-decoration','text-align','white-space','overflow-wrap','word-break','object-fit','box-shadow','opacity'];
type Piece=Body&{el:HTMLElement;x0:number;y0:number;wait?:number};
const SWEEP=520,GLIDE=480;
const ease=(q:number)=>1-Math.pow(1-q,3);
export function startGravity(mode:GravityMode,reset:()=>void){
 const layer=document.createElement('div');layer.className='gravity-world';layer.setAttribute('aria-hidden','true');
 const pieces:Piece[]=[];
 const brand=document.querySelector<HTMLElement>('.brand'),header=document.querySelector<HTMLElement>('.site-header');
 const keep=matchMedia('(max-width:800px)').matches;
 const ceiling=keep?Math.max(0,header?.getBoundingClientRect().bottom??60):Math.max(0,(brand?.getBoundingClientRect().bottom??36)+6);
 const w=innerWidth,h=innerHeight;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const up=mode==='earth'||mode==='moon';
 const zh=document.documentElement.lang.startsWith('zh');
 const selected=Array.from(document.querySelectorAll<HTMLElement>('main '+selector.split(',').join(',main ')+(keep?'':',.site-header nav a,.preferences button')+',.site-footer '+selector.split(',').join(',.site-footer ')));
 const visible=selected.filter(el=>{
  if(el.closest('[hidden],.sr-only,.build-ink,.build-cursor')||el===brand||el.classList.contains('portrait-wrap')||(mode==='zero'&&el.closest('.ball-stage')))return false;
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
  if(!isCanvas&&!isImage&&original.matches('button,a')){el.style.whiteSpace='nowrap';el.style.display='flex';el.style.alignItems='center';}
  if(isCanvas){const c=document.createElement('canvas');c.width=original.width;c.height=original.height;c.getContext('2d')?.drawImage(original,0,0);c.style.cssText='width:100%;height:100%;display:block';el.append(c);}
  else if(isImage){const image=original.cloneNode(false) as HTMLImageElement;image.removeAttribute('id');image.style.cssText='width:100%;height:100%;object-fit:cover;display:block';el.append(image);}
  else if(original instanceof HTMLInputElement||original instanceof HTMLTextAreaElement)el.textContent=original.value||original.placeholder;
  else if(original instanceof HTMLSelectElement)el.textContent=original.selectedOptions[0]?.textContent??'';
  else el.textContent=original.innerText||original.textContent;
  const p:Piece={el,x:left,y:top,w:width,h:height,vx:Math.sin(pieces.length*2.4)*22,vy:mode==='zero'?Math.cos(pieces.length*1.7)*32:0,x0:left,y0:top};
  el.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';layer.append(el);pieces.push(p);
 }
 if(!pieces.length&&mode!=='zero')return ()=>{};
 const root=document.documentElement;
 const bar=document.createElement('div');bar.className='gravity-bar';
 const label=document.createElement('span'),btn=document.createElement('button');
 label.textContent='g = '+(mode==='moon'?'1.62':mode==='zero'?'0':mode==='reverse'?'-9.81':'9.81')+' · '+(zh?'拖曳投擲':'drag to throw');
 btn.type='button';btn.textContent=zh?'[ 還原 ]':'[ reset ]';btn.setAttribute('aria-label',zh?'還原頁面':'Reset page');
 const tiltBtn=document.createElement('button'),acts=document.createElement('span');
 const canTilt=typeof DeviceOrientationEvent!=='undefined'&&matchMedia('(pointer:coarse)').matches;
 tiltBtn.type='button';tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';tiltBtn.setAttribute('aria-pressed','false');tiltBtn.setAttribute('aria-label',zh?'用手機傾斜控制重力':'Control gravity by tilting the phone');
 acts.className='gravity-acts';if(canTilt)acts.append(tiltBtn);acts.append(btn);
 bar.append(label,acts);
 if(reduced)bar.style.animation='none';
 document.body.append(layer,bar);root.dataset.gravity=mode;if(keep)root.dataset.gravityHeader='';
 const barH=bar.offsetHeight;
 const sweep=(goUp:boolean)=>{if(reduced)return;const line=document.createElement('div');line.className='gravity-scan'+(goUp?' up':'');layer.append(line);line.animate([{transform:'translateY('+(goUp?h:0)+'px)',opacity:0},{opacity:1,offset:.12},{transform:'translateY('+(goUp?0:h)+'px)',opacity:0}],{duration:SWEEP,easing:'linear',fill:'forwards'}).onfinish=()=>line.remove();};
 const frac=(p:Piece,goUp:boolean)=>{const f=Math.min(1,Math.max(0,(p.y0+p.h/2)/h));return goUp?1-f:f;};
 let orbitRoot:ReturnType<typeof createRoot>|null=null;
 if(mode==='zero'){const holder=document.createElement('div');holder.className='gravity-orbit';layer.append(holder);orbitRoot=createRoot(holder);orbitRoot.render(createElement(EightBall,{lang:zh?'zh':'en',orbital:true}));}
 const g=mode==='moon'?260:mode==='zero'?0:mode==='reverse'?-1500:1500;
 let frame=0,last=0,acc=0,t0=0,floor=h-(reduced?barH:0),leaving=false,gy=g,gx=0,tiltOn=false,tilt:{r:number;d:number}|null=null,onTilt:((e:DeviceOrientationEvent)=>void)|null=null,drag:{p:Piece;id:number;dx:number;dy:number;x:number;y:number;t:number}|null=null;
 const draw=(now=0)=>{for(const p of pieces){let jx=0;if(p.wait!==undefined&&t0&&now-t0>p.wait-150&&!p.held)jx=Math.round(Math.sin(now/22+p.y0))*.8;p.el.style.transform='translate3d('+(p.x+jx).toFixed(2)+'px,'+p.y.toFixed(2)+'px,0)';}};
 if(reduced&&g){for(let i=0;i<300;i++)stepGravity(pieces,w,floor,1/120,g,ceiling);draw();}
 else if(!reduced){for(const p of pieces){p.wait=frac(p,up)*SWEEP;p.held=true;}sweep(up);}
 function tick(now:number){
  if(!t0)t0=now;
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;
  const since=now-t0;
  if(!reduced)floor=h-barH*ease(Math.min(1,since/SWEEP));
  for(const p of pieces)if(p.wait!==undefined&&since>=p.wait){p.wait=undefined;if(!drag||drag.p!==p)p.held=false;}
  while(acc>=1/120){stepGravity(pieces,w,floor,1/120,gy,ceiling,gx);acc-=1/120;}
  draw(now);frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 const down=(e:PointerEvent)=>{if(leaving||drag||e.button!==0)return;const p=pieces.find(v=>v.el===e.target||v.el.contains(e.target as Node));if(!p)return;e.preventDefault();p.held=true;p.vx=0;p.vy=0;drag={p,id:e.pointerId,dx:e.clientX-p.x,dy:e.clientY-p.y,x:e.clientX,y:e.clientY,t:performance.now()};layer.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;const {p}=drag,now=performance.now(),dt=Math.max(.008,(now-drag.t)/1000);p.x=Math.max(0,Math.min(w-p.w,e.clientX-drag.dx));p.y=Math.max(ceiling,Math.min(floor-p.h,e.clientY-drag.dy));p.vx=Math.max(-1800,Math.min(1800,(e.clientX-drag.x)/dt));p.vy=Math.max(-1800,Math.min(1800,(e.clientY-drag.y)/dt));drag.x=e.clientX;drag.y=e.clientY;drag.t=now;};
 const up2=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;drag.p.held=drag.p.wait!==undefined;if(performance.now()-drag.t>100||e.type==='pointercancel'){drag.p.vx=0;drag.p.vy=0;}drag=null;};
 /* Leaving: pieces glide back to where they came from, then the page is restored. */
 const leave=()=>{
  if(leaving)return;leaving=true;
  if(reduced){reset();return;}
  cancelAnimationFrame(frame);drag=null;layer.style.pointerEvents='none';
  root.dataset.gravityLeave='';layer.classList.add('out');bar.classList.add('out');
  sweep(!up);
  const from=pieces.map(p=>({x:p.x,y:p.y,d:frac(p,!up)*160})),t1=performance.now();
  const step=(now:number)=>{
   let done=true;
   pieces.forEach((p,i)=>{const f=from[i],q=Math.min(1,Math.max(0,(now-t1-f.d)/GLIDE)),e=ease(q);if(q<1)done=false;p.x=f.x+(p.x0-f.x)*e;p.y=f.y+(p.y0-f.y)*e;});
   draw();
   if(done)reset();else frame=requestAnimationFrame(step);
  };
  frame=requestAnimationFrame(step);
 };
 btn.addEventListener('click',leave);
 const tiltStop=()=>{if(onTilt)removeEventListener('deviceorientation',onTilt);onTilt=null;tiltOn=false;gy=g;gx=0;tiltBtn.setAttribute('aria-pressed','false');tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';};
 const tiltStart=()=>{
  const G=mode==='zero'?500:Math.abs(g)||1500,sign=mode==='reverse'?-1:1;let got=false,sr=0,sd=1;
  onTilt=(e:DeviceOrientationEvent)=>{
   if(e.beta==null||e.gamma==null)return;got=true;
   const b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180,x=Math.cos(b)*Math.sin(c),y=-Math.sin(b);
   const a=((screen.orientation?.angle??0)%360+360)%360;
   const [r,u]=a===90?[-y,x]:a===180?[-x,-y]:a===270?[y,-x]:[x,y];
   sr+=(r-sr)*.25;sd+=(-u-sd)*.25;
   gx=sign*sr*G;gy=sign*sd*G;
  };
  addEventListener('deviceorientation',onTilt);tiltOn=true;tiltBtn.setAttribute('aria-pressed','true');tiltBtn.textContent=zh?'[ 傾斜 ✓ ]':'[ tilt ✓ ]';
  setTimeout(()=>{if(tiltOn&&!got){tiltStop();tiltBtn.textContent=zh?'[ 無感測器 ]':'[ no sensor ]';}},1500);
 };
 tiltBtn.addEventListener('click',async()=>{
  if(tiltOn){tiltStop();return;}
  const D=DeviceOrientationEvent as unknown as {requestPermission?:()=>Promise<string>};
  try{if(D.requestPermission&&await D.requestPermission()!=='granted'){tiltBtn.textContent=zh?'[ 已拒絕 ]':'[ denied ]';return;}}catch{tiltBtn.textContent=zh?'[ 已拒絕 ]':'[ denied ]';return;}
  if(!leaving)tiltStart();
 });
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();leave();}};
 layer.addEventListener('pointerdown',down);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',up2);layer.addEventListener('pointercancel',up2);layer.addEventListener('lostpointercapture',up2);window.addEventListener('keydown',key,true);window.addEventListener('resize',reset);window.addEventListener('hashchange',reset);
 return()=>{if(onTilt)removeEventListener('deviceorientation',onTilt);cancelAnimationFrame(frame);orbitRoot?.unmount();layer.remove();bar.remove();delete root.dataset.gravity;delete root.dataset.gravityHeader;delete root.dataset.gravityLeave;window.removeEventListener('keydown',key,true);window.removeEventListener('resize',reset);window.removeEventListener('hashchange',reset);};
}
