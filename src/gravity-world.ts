import {planRepair,repairAgents,type RepairAgent} from './gravity-repair.js';
import {captureLines} from './gravity-capture.js';
import {GravitySimulation,type Body} from './gravity-physics.js';
import {createRoot} from 'react-dom/client';
import {createElement} from 'react';
import {EightBall} from './eight-ball.js';
import {acceleration,gravityLabel,gravityModes,approachGravity,type GravityMode} from './gravity-mode.js';
export type {GravityMode} from './gravity-mode.js';
import {canUseTilt,requestTiltPermission,type TiltPermission} from './gravity-sensor.js';
export type GravitySession={dispose:()=>void;setMode:(mode:GravityMode)=>void;restore:()=>void};
const selector='h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,table,img,canvas,button,input,select,textarea,a,label,time,hr,.record-number,.record-meta,.record-stack>span,.provenance-note>span,.prompt,.current-role,.chat-toolbar-label,.rpg-speaker,.search-count,.byte-result,.section-heading>span,.footer-prompt,.shell-response,.shell-history-entry,.ball-controls>span';
const props=['font','font-family','font-size','font-weight','font-style','line-height','letter-spacing','color','background-color','border','border-radius','padding','text-decoration','text-align','white-space','overflow-wrap','word-break','object-fit','box-shadow'];
type Piece=Body&{el:HTMLElement;x0:number;y0:number;agent:RepairAgent;priority?:number};
function identityPriority(el:HTMLElement):number|undefined{if(el.matches('.identity-name'))return 0;if(el.matches('.portrait,.portrait-son'))return 1;if(el.matches('.ball-canvas'))return 2;return undefined;}
function owner(el:HTMLElement):RepairAgent{if(identityPriority(el)!==undefined)return 'eric';const source=el.closest('.build-text')??el.querySelector('.build-text');for(const agent of repairAgents)if(source?.classList.contains('build-'+agent))return agent;if(el.closest('#experience'))return 'care';if(el.closest('#research,.publication,.writing,.reading'))return 'research';if(el.closest('#projects,.hero-object,.ai-page'))return 'eng';return 'profile';}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const ease=(q:number)=>1-Math.pow(1-q,3);
export function startGravity(mode:GravityMode,reset:()=>void,initialTilt?:Promise<TiltPermission>):GravitySession{
 const root=document.documentElement,w=innerWidth,h=innerHeight,scroll0=scrollY;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,zh=root.lang.startsWith('zh');
 const layer=document.createElement('div');layer.className='gravity-world';layer.setAttribute('aria-hidden','true');
 const pieces:Piece[]=[];const priorFocus=document.activeElement as HTMLElement|null;
 const brand=document.querySelector<HTMLElement>('.brand'),footer=document.querySelector<HTMLElement>('.site-footer');
 const footerOriginalHeight=footer?.offsetHeight??0;root.style.setProperty('--gravity-footer-space',footerOriginalHeight+'px');
 // Capture the entire document, including records above and below the current viewport.
 const selected=Array.from(document.querySelectorAll<HTMLElement>('main '+selector.split(',').join(',main ')+',.site-header nav a,.preferences button,.visit-memory>span,.visit-memory>a,.visit-memory>button,.blame-banner>span,.blame-banner>button'));
 const candidates=selected.filter(el=>{
  if(el.closest('[hidden],.sr-only,.build-ink,.build-cursor')||el===brand||el.classList.contains('portrait-wrap'))return false;
  if(el.matches('.portrait')){const alternate=el.parentElement?.querySelector<HTMLImageElement>('.portrait-son');if(alternate&&getComputedStyle(alternate).visibility==='visible'&&getComputedStyle(alternate).display!=='none'&&Number(getComputedStyle(alternate).opacity)>0)return false;}
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>2&&r.height>2&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>0;
 });
 const set=new Set(candidates);
 for(const original of candidates){
  let ancestor=original.parentElement,covered=false;while(ancestor){if(set.has(ancestor)){covered=true;break;}ancestor=ancestor.parentElement;}if(covered)continue;
  let r=original.getBoundingClientRect();
  const computed=getComputedStyle(original),isCanvas=original instanceof HTMLCanvasElement,isImage=original instanceof HTMLImageElement;
  const control=original.matches('button,input,select,textarea,pre,table,hr,.footer-prompt,.record-stack,.shell-response,.shell-history-entry')||isCanvas||isImage;
  if(!control){const range=document.createRange();range.selectNodeContents(original);const textRect=range.getBoundingClientRect();if(textRect.width>2&&textRect.height>2)r=textRect;}
  let crop:{x:number;y:number;w:number;h:number}|null=null;
  if(isCanvas&&original.classList.contains('ball-canvas')){
   const d=Number(original.dataset.ballDiameter);
   if(d>8&&d<=Math.min(r.width,r.height)){crop={x:(Number(original.dataset.ballCenterX)||r.width/2)-d/2,y:(Number(original.dataset.ballCenterY)||r.height*.49)-d/2,w:d,h:d};r=new DOMRect(r.left+crop.x,r.top+crop.y,d,d);}
  }
  const appendPiece=(el:HTMLElement,rect:DOMRect,circle=false)=>{
   const width=Math.max(3,Math.min(w-2,rect.width)),height=Math.max(3,rect.height),left=clamp(rect.left,1,Math.max(1,w-width-1)),top=rect.top+scroll0;
   const i=pieces.length;
   Object.assign(el.style,{width:width+'px',height:height+'px',margin:'0',boxSizing:'border-box',overflow:'hidden',position:'absolute',left:'0',top:'0',pointerEvents:'auto',transformOrigin:'50% 50%'});
   el.dataset.originalX=String(left);el.dataset.originalY=String(top);el.dataset.originalWidth=String(rect.width);el.dataset.originalHeight=String(rect.height);el.dataset.offscreen=String(rect.bottom<=0||rect.top>=h);
   const p:Piece={el,x:left,y:top,w:width,h:height,vx:Math.sin(i*2.4)*24,vy:mode==='zero'?Math.cos(i*1.7)*22:0,angle:0,omega:Math.sin(i*1.618)*.28,circle,x0:left,y0:top,agent:owner(original),priority:identityPriority(original)};el.dataset.repairOwner=p.agent;layer.append(el);pieces.push(p);
  };
  if(!control){
   const lines=captureLines(original);
   if(lines.length){for(const line of lines){const el=document.createElement('div');el.className='gravity-piece gravity-text-line';el.dataset.source=original.className.toString().split(' ')[0]||original.tagName.toLowerCase();
     for(const key of ['font','font-size','font-family','font-weight','font-style','letter-spacing','color','text-decoration'])el.style.setProperty(key,computed.getPropertyValue(key));
     el.style.cssText+=';white-space:pre;line-height:'+line.rect.height+'px;padding:0;background:var(--paper);';
     el.textContent=line.text;appendPiece(el,line.rect);
   }continue;}
  }
  const width=Math.min(w-2,r.width),height=r.height,left=clamp(r.left,1,Math.max(1,w-width-1)),top=r.top+scroll0;
  if(width<3||height<3)continue;
  const el=document.createElement('div');el.className='gravity-piece';el.dataset.source=original.id||original.className.toString().split(' ')[0]||original.tagName.toLowerCase();
  el.dataset.originalY=top.toFixed(1);el.dataset.offscreen=String(r.bottom<=0||r.top>=h);
  for(const key of props)el.style.setProperty(key,computed.getPropertyValue(key));
  Object.assign(el.style,{width:width+'px',height:height+'px',margin:'0',boxSizing:'border-box',overflow:'hidden',position:'absolute',left:'0',top:'0',pointerEvents:'auto',transformOrigin:'50% 50%'});
  if(!isCanvas&&!isImage&&original.matches('button,a')){el.style.display='flex';el.style.alignItems='center';}
  if(isCanvas){
   const c=document.createElement('canvas');const originalRect=original.getBoundingClientRect(),sx=original.width/originalRect.width,sy=original.height/originalRect.height;
   c.width=Math.max(1,Math.round(crop?crop.w*sx:original.width));c.height=Math.max(1,Math.round(crop?crop.h*sy:original.height));
   const ctx=c.getContext('2d');if(crop)ctx?.drawImage(original,crop.x*sx,crop.y*sy,crop.w*sx,crop.h*sy,0,0,c.width,c.height);else ctx?.drawImage(original,0,0);
   c.style.cssText='width:100%;height:100%;display:block';el.append(c);
   }else if(isImage){
   // Keep the source image's exact content box and paint properties. The
   // physical wrapper must not add a second border or responsive image rules.
   const image=document.createElement('img');
   image.src=original.currentSrc||original.src;image.alt='';image.draggable=false;image.decoding='sync';
   for(const key of ['background-color','background-image','border-top','border-right','border-bottom','border-left','border-radius','padding','object-fit','object-position','image-rendering','filter','box-shadow','opacity'])image.style.setProperty(key,computed.getPropertyValue(key));
   Object.assign(image.style,{position:'static',display:'block',width:'100%',height:'100%',minWidth:'0',minHeight:'0',maxWidth:'none',maxHeight:'none',boxSizing:'border-box',margin:'0',transform:'none',flex:'none'});
   Object.assign(el.style,{border:'0',borderRadius:'0',padding:'0',background:'transparent',boxShadow:'none'});
   el.append(image);
  }
  else if(original instanceof HTMLInputElement||original instanceof HTMLTextAreaElement)el.textContent=original.value||original.placeholder;
  else if(original instanceof HTMLSelectElement)el.textContent=original.selectedOptions[0]?.textContent??'';
  else if(original.matches('.footer-prompt'))el.textContent='eric@local:~$ _';
  else{
   // BuildText reserves its complete text even when the visitor has not scrolled to it yet.
   const copy=original.cloneNode(true) as HTMLElement;
   for(const node of copy.querySelectorAll('.build-text')){const complete=node.querySelector('.build-reserve')?.textContent;if(complete)node.replaceWith(document.createTextNode(complete));}
   copy.querySelectorAll('.sr-only,[hidden],.build-cursor').forEach(n=>n.remove());
   el.textContent=copy.textContent?.trim()||original.innerText;
   if(original.matches('button')&&!el.textContent?.trim()){const svg=original.querySelector('svg');if(svg){const icon=svg.cloneNode(true) as SVGElement;icon.style.cssText='display:block;margin:auto;color:inherit';el.append(icon);}}
  }
  if(!isCanvas&&!isImage&&!original.matches('hr')&&!el.textContent?.trim()&&!el.children.length)continue;
  if(!isCanvas&&!isImage&&computed.backgroundColor==='rgba(0, 0, 0, 0)')el.style.background='var(--paper)';appendPiece(el,r,!!crop);
 }
 for(const original of document.querySelectorAll<HTMLElement>('main .content-section,main .record,main .publication,.site-header')){const r=original.getBoundingClientRect(),cs=getComputedStyle(original);if(!r.width||!r.height||original.closest('[hidden]'))continue;for(const side of ['top','bottom'] as const){const bw=parseFloat(cs.getPropertyValue('border-'+side+'-width'));if(!bw||cs.getPropertyValue('border-'+side+'-style')==='none')continue;const el=document.createElement('div');el.className='gravity-piece gravity-rule';el.dataset.source='divider';el.style.cssText='position:absolute;left:0;top:0;width:'+r.width+'px;height:3px;border-top:'+bw+'px '+cs.getPropertyValue('border-'+side+'-style')+' '+cs.getPropertyValue('border-'+side+'-color');const y=(side==='top'?r.top:r.bottom)-bw/2+scroll0;el.dataset.originalX=String(r.left);el.dataset.originalY=String(y);const p:Piece={el,x:r.left,y,w:Math.min(w-2,r.width),h:3,vx:0,vy:0,angle:0,omega:.05,x0:r.left,y0:y,agent:owner(original)};layer.append(el);pieces.push(p);}}
 if(!pieces.length&&mode!=='zero'){root.style.removeProperty('--gravity-footer-space');return {dispose:()=>{},setMode:()=>{},restore:reset};}
 const bar=document.createElement('div');bar.className='gravity-bar';
 const label=document.createElement('span'),btn=document.createElement('button'),tiltBtn=document.createElement('button'),acts=document.createElement('span');
 const select=document.createElement('select');select.className='gravity-mode';select.setAttribute('aria-label',zh?'重力模式':'Gravity mode');
 const modeNames={earth:zh?'地球':'Earth',moon:zh?'月球':'Moon',zero:zh?'零重力':'Zero',reverse:zh?'反向':'Reverse'};
 for(const m of gravityModes){const option=document.createElement('option');option.value=m;option.textContent=modeNames[m];select.append(option);}select.value=mode;
 label.textContent='g = '+gravityLabel[mode];label.title=zh?'拖曳物件可施力；場景不可手動捲動。':'Throw pieces; the scene cannot be manually scrolled.';
 btn.type='button';btn.textContent=zh?'[ 還原 ]':'[ reset ]';btn.setAttribute('aria-label',zh?'還原頁面':'Reset page');
 const canTilt=canUseTilt();
 tiltBtn.type='button';tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';tiltBtn.setAttribute('aria-pressed','false');tiltBtn.setAttribute('aria-label',zh?'用手機傾斜控制重力':'Control gravity by tilting the phone');
 acts.className='gravity-acts';acts.append(select);if(canTilt)acts.append(tiltBtn);acts.append(btn);bar.append(label,acts);
 if(reduced)bar.style.animation='none';
 document.body.append(layer,bar);const barH=bar.offsetHeight;
 const originalDocumentHeight=root.scrollHeight;
 // The floor is at the end of the document, not at the current scroll position.
 const ceiling=0,floor=pieces.reduce((end,p)=>Math.max(end,p.y+p.h+16),Math.max(h-barH,originalDocumentHeight-footerOriginalHeight));
 let dockHeight=barH+(footer?.offsetHeight??0),worldH=floor+dockHeight,maxCamera=Math.max(scroll0,0,worldH-h);
 const oldOverflow=document.body.style.overflow,oldRootOverflow=root.style.overflow,oldOverscroll=root.style.overscrollBehavior;
 document.body.style.overflow='hidden';root.style.overflow='hidden';root.style.overscrollBehavior='none';root.dataset.gravity=mode;
 // Lock the document even for keyboard scrolling or programmatic focus changes.
 const lockScroll=()=>{if(!disposed&&(Math.abs(scrollY-scroll0)>.5||scrollX!==0))window.scrollTo({left:0,top:scroll0,behavior:'instant'});};
 const sim=new GravitySimulation(pieces,w,floor,ceiling);
 layer.dataset.pieces=String(pieces.length);layer.dataset.offscreen=String(pieces.filter(p=>p.el.dataset.offscreen==='true').length);layer.dataset.worldHeight=String(worldH);
 let orbitRoot:ReturnType<typeof createRoot>|null=null,orbitHolder:HTMLDivElement|null=null;
 const showOrbit=(show:boolean)=>{if(show&&!orbitHolder){orbitHolder=document.createElement('div');orbitHolder.className='gravity-orbit';layer.append(orbitHolder);orbitRoot=createRoot(orbitHolder);orbitRoot.render(createElement(EightBall,{lang:zh?'zh':'en',orbital:true}));}
  if(orbitHolder){orbitHolder.dataset.active=String(show);orbitHolder.inert=!show;}};
 showOrbit(mode==='zero');
 let g=acceleration[mode],frame=0,last=0,acc=0,elapsed=0,leaving=false,disposed=false,gy=g,gx=0,tiltOn=false,onTilt:((e:DeviceOrientationEvent)=>void)|null=null,tiltTimeout=0;
 let tiltX=0,tiltY=1,permissionRequest=0,tiltHasSample=false;
 window.addEventListener('scroll',lockScroll,{passive:true});
 let camera=clamp(scroll0,0,maxCamera),targetCamera=camera,follow=!!g;
 const dockLayout=()=>{const footerHeight=footer?.offsetHeight??0,keyboard=Math.max(0,innerHeight-(window.visualViewport?.height??innerHeight)-(window.visualViewport?.offsetTop??0));const previousMax=maxCamera;dockHeight=bar.offsetHeight+footerHeight;worldH=floor+dockHeight;maxCamera=Math.max(scroll0,0,worldH-innerHeight+keyboard);root.style.setProperty('--gravity-footer-height',footerHeight+'px');root.style.setProperty('--gravity-keyboard',keyboard+'px');layer.dataset.worldHeight=String(worldH);if(!leaving){if(Math.abs(targetCamera-previousMax)<1)targetCamera=maxCamera;else targetCamera=clamp(targetCamera,0,maxCamera);camera=clamp(camera,0,maxCamera);}};
 const dockObserver=new ResizeObserver(dockLayout);if(footer)dockObserver.observe(footer);dockObserver.observe(bar);window.visualViewport?.addEventListener('resize',dockLayout);window.visualViewport?.addEventListener('scroll',dockLayout);dockLayout();
 let tracked=pieces.filter(p=>p.y>=scroll0&&p.y+p.h<=scroll0+h).sort((a,b)=>Math.abs(a.y-scroll0-h*.45)-Math.abs(b.y-scroll0-h*.45))[0];const rendered=new WeakMap<Piece,string>();
 let drag:{p:Piece|null;id:number;x:number;y:number;t:number;vx:number;vy:number}|null=null;
 const draw=()=>{
  let rotated=0,visible=0;for(const p of pieces){
   const angle=p.angle??0,screenY=p.y-camera,extent=Math.hypot(p.w,p.h)/2;
   const shown=screenY+p.h/2+extent>=-12&&screenY+p.h/2-extent<=h+12;
   const transform=shown?'translate3d('+p.x.toFixed(2)+'px,'+screenY.toFixed(2)+'px,0) rotate('+angle.toFixed(5)+'rad)':'hidden';if(shown)visible++;if(rendered.get(p)!==transform){rendered.set(p,transform);p.el.style.visibility=shown?'visible':'hidden';if(shown)p.el.style.transform=transform;p.el.dataset.angle=angle.toFixed(4);}if(Math.abs(Math.sin(angle))>.045)rotated++;
  }
  layer.dataset.rotated=String(rotated);layer.dataset.visiblePieces=String(visible);layer.dataset.camera=camera.toFixed(1);layer.dataset.gravityY=gy.toFixed(2);layer.dataset.gravityX=gx.toFixed(2);layer.dataset.mode=mode;layer.dataset.floor=String(floor);layer.dataset.ceiling=String(ceiling);
 };
 if(reduced&&g){camera=targetCamera=g>0?maxCamera:0;const steps=Math.min(1200,Math.ceil((Math.sqrt(2*worldH/Math.abs(g))+2.5)*120));for(let i=0;i<steps;i++)sim.step(1/120,g);}
 draw();
 function tick(now:number){
  if(document.hidden){last=0;acc=0;frame=requestAnimationFrame(tick);return;}
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;elapsed+=dt;
  const useTilt=tiltOn&&tiltHasSample,magnitude=mode==='zero'&&useTilt?500:Math.abs(g),sign=g<0?-1:1;
  const tx=useTilt?tiltX*magnitude*sign:0,ty=useTilt?tiltY*magnitude*sign:g;
  while(acc>=1/120){const oldY=gy,oldX=gx;gy=approachGravity(gy,ty,1/120,reduced);gx=approachGravity(gx,tx,1/120,reduced);if(Math.abs(gy-oldY)+Math.abs(gx-oldX)>1)sim.wake();sim.step(1/120,gy,gx);acc-=1/120;}
  if(useTilt&&Math.abs(gy)>Math.max(1,magnitude*.3)&&follow)targetCamera=gy>0?maxCamera:0;
  if(follow&&!drag){if(tracked&&!reduced&&!useTilt){const y=clamp(tracked.y-h*.45,0,maxCamera);targetCamera=elapsed>Math.sqrt(2*worldH/Math.max(1,Math.abs(g)))+3?(g>0?maxCamera:0):g>0?Math.max(targetCamera,y):g<0?Math.min(targetCamera,y):targetCamera;if(Math.abs(tracked.vy)<15&&Math.abs(tracked.omega??0)<.1&&elapsed>Math.sqrt(2*worldH/Math.max(1,Math.abs(g)))+2)targetCamera=g>0?maxCamera:0;}camera+=(targetCamera-camera)*(1-Math.exp(-dt*3.3));if(Math.abs(targetCamera-camera)<.5)camera=targetCamera;}
  draw();frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 const down=(e:PointerEvent)=>{
  if(leaving||drag||e.button!==0||!e.isPrimary||(e.target as Element)?.closest('.gravity-orbit'))return;
  const p=pieces.find(v=>v.el===e.target||v.el.contains(e.target as Node))??null;
  e.preventDefault();if(!p)return;follow=false;drag={p,id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),vx:0,vy:0};
  if(p)sim.hold(p,e.clientX,e.clientY+camera);layer.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent)=>{
  if(!drag||e.pointerId!==drag.id)return;const now=performance.now(),dt=Math.max(.008,(now-drag.t)/1000),dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.vx=drag.vx*.3+dx/dt*.7;drag.vy=drag.vy*.3+dy/dt*.7;
  if(drag.p)sim.move(clamp(e.clientX,0,w),clamp(e.clientY+camera,ceiling,floor));
  drag.x=e.clientX;drag.y=e.clientY;drag.t=now;
 };
 const up=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;const fling=performance.now()-drag.t<110&&e.type==='pointerup';sim.release(fling?drag.vx:undefined,fling?drag.vy:undefined);drag=null;follow=mode!=='zero';};
 const wheel=(e:WheelEvent)=>{if(e.cancelable&&!(e.target instanceof Element&&e.target.closest('.gravity-transcript')))e.preventDefault();};
 const touchScroll=(e:TouchEvent)=>{if(e.cancelable&&!(e.target instanceof Element&&e.target.closest('select,.site-footer')))e.preventDefault();};
 const leave=()=>{
  if(leaving||disposed)return;leaving=true;if(reduced){reset();return;}
  cancelAnimationFrame(frame);drag=null;sim.release();tiltStop();gy=gx=0;layer.style.pointerEvents='none';root.dataset.gravityLeave='';layer.classList.add('out');showOrbit(false);select.disabled=true;tiltBtn.disabled=true;btn.disabled=true;
  const cam0=camera,t0=performance.now(),plan=planRepair(pieces,camera,Math.max(120,h-dockHeight),w);
  const labels={eric:'eric himself',profile:zh?'識別':'profile',eng:zh?'工程':'eng',care:zh?'臨床':'care',research:zh?'研究':'research'};
  const cursors=new Map(repairAgents.map(agent=>{
   const cursor=document.createElement('span');cursor.className='gravity-repair-cursor build-cursor build-'+agent;cursor.dataset.agent=agent;cursor.setAttribute('aria-hidden','true');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 16 20');svg.setAttribute('width','13');svg.setAttribute('height','16');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z');path.setAttribute('fill','currentColor');path.setAttribute('stroke','var(--paper)');path.setAttribute('stroke-width','1');svg.append(path);
   const caption=document.createElement('b');caption.textContent=labels[agent];cursor.append(svg,caption);layer.append(cursor);return [agent,{cursor,caption}] as const;
  }));
  layer.dataset.repair='active';layer.dataset.restored='0';
  const step=(now:number)=>{
   if(disposed)return;const time=Math.min(plan.total,now-t0),q=time/plan.total;
   camera=cam0+(scroll0-cam0)*ease(q);const state=plan.step(time);draw();
   layer.dataset.restored=String(state.restored);label.textContent=(zh?'重組 ':'repair ')+state.restored+'/'+pieces.length;
   for(const data of state.cursors){const item=cursors.get(data.agent)!;const x=data.point.x,y=data.point.y-camera;
    item.cursor.dataset.phase=data.phase;item.cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';item.cursor.style.visibility=data.phase==='done'||y<0||y>innerHeight-dockHeight?'hidden':'visible';item.caption.textContent=labels[data.agent]+(data.count>1?' ×'+data.count:'');}
   if(state.done){layer.dataset.repair='complete';layer.dataset.repairExact=String(pieces.every(p=>p.x===p.x0&&p.y===p.y0&&p.angle===0));frame=requestAnimationFrame(()=>reset());}else frame=requestAnimationFrame(step);
  };frame=requestAnimationFrame(step);
 };
 btn.addEventListener('click',leave);
 const tiltStop=()=>{permissionRequest++;clearTimeout(tiltTimeout);tiltBtn.disabled=false;tiltBtn.dataset.state='off';if(onTilt)removeEventListener('deviceorientation',onTilt);onTilt=null;tiltOn=false;tiltHasSample=false;tiltX=0;tiltY=1;tiltBtn.setAttribute('aria-pressed','false');tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';};
 const tiltStart=()=>{
  if(tiltOn||disposed||leaving)return;
  let got=false,sr=0,sd=1;
  onTilt=(e:DeviceOrientationEvent)=>{
   if(e.beta==null||e.gamma==null||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;got=true;tiltHasSample=true;
   const b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180,x=Math.cos(b)*Math.sin(c),y=-Math.sin(b);
   const a=((screen.orientation?.angle??0)%360+360)%360;
   const [r,u]=a===90?[-y,x]:a===180?[-x,-y]:a===270?[y,-x]:[x,y];
   sr+=(r-sr)*.25;sd+=(-u-sd)*.25;tiltX=sr;tiltY=sd;
  };
  addEventListener('deviceorientation',onTilt);tiltOn=true;tiltBtn.dataset.state='on';tiltBtn.setAttribute('aria-pressed','true');tiltBtn.textContent=zh?'[ 傾斜 ✓ ]':'[ tilt ✓ ]';
  tiltTimeout=window.setTimeout(()=>{if(tiltOn&&!got){tiltStop();tiltBtn.dataset.state='no-sensor';tiltBtn.textContent=zh?'[ 無感測器 ]':'[ no sensor ]';}},1500);
 };
 const enableTilt=(permission:Promise<TiltPermission>)=>{
  const id=++permissionRequest;tiltBtn.disabled=true;tiltBtn.dataset.state='asking';tiltBtn.textContent=zh?'[ 授權中 ]':'[ asking ]';
  tiltBtn.title=zh?'允許動態與方向感測器，傾斜手機即可改變重力方向。':'Allow motion access to bend gravity by tilting your device.';
  void permission.then(result=>{
   if(disposed||leaving||id!==permissionRequest)return;
   tiltBtn.disabled=false;
   if(result==='granted'){tiltStart();return;}
   tiltBtn.dataset.state=result;tiltBtn.textContent=result==='denied'?(zh?'[ 已拒絕 ]':'[ denied ]'):result==='retry'?(zh?'[ 啟用傾斜 ]':'[ enable tilt ]'):(zh?'[ 無感測器 ]':'[ no sensor ]');
  });
 };
 tiltBtn.addEventListener('click',()=>{if(tiltOn){tiltStop();return;}enableTilt(requestTiltPermission(true));});
 if(canTilt&&initialTilt)enableTilt(initialTilt);
 const setMode=(next:GravityMode)=>{if(leaving||disposed||next===mode||!gravityModes.includes(next))return;mode=next;g=acceleration[next];root.dataset.gravity=mode;select.value=mode;label.textContent='g = '+gravityLabel[mode];elapsed=0;targetCamera=camera;follow=mode!=='zero';tracked=pieces.filter(p=>p.y+p.h>=camera&&p.y<=camera+h).sort((a,b)=>Math.abs(a.y-camera-h*.45)-Math.abs(b.y-camera-h*.45))[0]??tracked;sim.wake();showOrbit(mode==='zero');if(reduced){gy=g;gx=0;targetCamera=g>0?maxCamera:g<0?0:camera;camera=targetCamera;}draw();};
 select.addEventListener('change',()=>setMode(select.value as GravityMode));
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();leave();return;}if(!(e.target instanceof HTMLElement&&e.target.closest('.gravity-bar,.gravity-orbit,.site-footer'))&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)){e.preventDefault();}};
 layer.addEventListener('pointerdown',down);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',up);layer.addEventListener('lostpointercapture',up);window.addEventListener('wheel',wheel,{passive:false,capture:true});window.addEventListener('touchmove',touchScroll,{passive:false,capture:true});
 window.addEventListener('keydown',key,true);const resize=()=>{if(innerWidth!==w||!matchMedia('(pointer:coarse)').matches)reset();else dockLayout();};window.addEventListener('resize',resize);window.addEventListener('hashchange',reset);
 return {setMode,restore:leave,dispose:()=>{disposed=true;dockObserver.disconnect();window.visualViewport?.removeEventListener('resize',dockLayout);window.visualViewport?.removeEventListener('scroll',dockLayout);root.style.removeProperty('--gravity-footer-space');root.style.removeProperty('--gravity-footer-height');root.style.removeProperty('--gravity-keyboard');tiltStop();cancelAnimationFrame(frame);sim.dispose();orbitRoot?.unmount();layer.remove();bar.remove();document.body.style.overflow=oldOverflow;root.style.overflow=oldRootOverflow;root.style.overscrollBehavior=oldOverscroll;window.removeEventListener('scroll',lockScroll);window.removeEventListener('wheel',wheel,true);window.removeEventListener('touchmove',touchScroll,true);delete root.dataset.gravity;requestAnimationFrame(()=>{window.scrollTo({top:scroll0,behavior:'instant'});if(priorFocus?.isConnected&&!(matchMedia('(pointer: coarse)').matches&&priorFocus.matches('input,textarea')))priorFocus.focus({preventScroll:true});});delete root.dataset.gravityHeader;delete root.dataset.gravityLeave;window.removeEventListener('keydown',key,true);window.removeEventListener('resize',resize);window.removeEventListener('hashchange',reset);}};
}
