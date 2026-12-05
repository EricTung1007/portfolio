import {syncTerminalViewport,terminalViewport} from './terminal-viewport.js';
import {readSurface,rememberSurface} from './ascii-snapshot.js';
import {agentLabel} from './agent-labels.js';
import {gravityDock} from './gravity-dock.js';
import {unmaskedBall} from './ball-composite.js';
import {canvasBallState,rotateScreen,restoreBallState} from './ball-state.js';
import {planRepair,repairAgents,type RepairAgent} from './gravity-repair.js';
import {orbitFrame,orbitTargetBox,type OrbitGeometry,type OrbitTransition} from './orbit-transition.js';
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
function identityPriority(el:HTMLElement):number|undefined{if(el.matches('.identity-name'))return 0;if(el.matches('.portrait,.portrait-son,.portrait-selected'))return 1;if(el.matches('.ball-canvas'))return 2;return undefined;}
function owner(el:HTMLElement):RepairAgent{if(identityPriority(el)!==undefined)return 'profile';const source=el.closest('.build-text')??el.querySelector('.build-text');for(const agent of repairAgents)if(source?.classList.contains('build-'+agent))return agent;if(el.closest('#experience'))return 'care';if(el.closest('#research,.publication,.writing,.reading'))return 'research';if(el.closest('#projects,.hero-object,.ai-page'))return 'eng';return 'profile';}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const ease=(q:number)=>1-Math.pow(1-q,3);
export function startGravity(mode:GravityMode,reset:()=>void,initialTilt?:Promise<TiltPermission>):GravitySession{
 const root=document.documentElement,w=innerWidth,h=innerHeight,scroll0=scrollY,route0=location.hash;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,zh=root.lang.startsWith('zh');
 const layer=document.createElement('div');layer.className='gravity-world';
 const pieces:Piece[]=[];const priorFocus=document.activeElement as HTMLElement|null;
 const brand=document.querySelector<HTMLElement>('.brand'),footer=document.querySelector<HTMLElement>('.site-footer');
 const originalDocumentHeight=root.scrollHeight,footerOccupiedHeight=footer&&getComputedStyle(footer).position!=='fixed'?footer.offsetHeight:0,wasHidden=footer?.hidden??false,originalStyle=footer?.getAttribute('style');
 if(footer&&wasHidden){footer.hidden=false;footer.style.position='fixed';footer.style.visibility='hidden';footer.style.bottom='0';}
 const footerOriginalHeight=footer?.offsetHeight??0;
 const dock=gravityDock(footer??null,reduced);
 const terminal=footer?.querySelector<HTMLElement>('.footer-terminal'),hadOutput=terminal?.getAttribute('data-has-output')==='true'||!!document.querySelector('.ai-page .terminal-history .rpg-message');
 const footerStyle=footer&&getComputedStyle(footer),terminalStyle=terminal&&getComputedStyle(terminal);if(footerStyle&&footer){root.style.setProperty('--gravity-footer-width',footer.getBoundingClientRect().width+'px');root.style.setProperty('--gravity-footer-padding',footerStyle.padding);root.style.setProperty('--gravity-footer-wrap',footerStyle.flexWrap);root.style.setProperty('--gravity-footer-align',footerStyle.alignItems);}if(terminalStyle&&terminal){root.style.setProperty('--gravity-terminal-flex','0 0 '+terminal.getBoundingClientRect().width+'px');root.style.setProperty('--gravity-terminal-width',terminal.getBoundingClientRect().width+'px');}
 if(footer&&wasHidden){if(originalStyle===null||originalStyle===undefined)footer.removeAttribute('style');else footer.setAttribute('style',originalStyle);footer.hidden=true;}
 root.style.setProperty('--gravity-footer-space',footerOccupiedHeight+'px');root.dataset.gravityHadOutput=String(hadOutput);
 // Capture the entire document, including records above and below the current viewport.
 const selected=Array.from(document.querySelectorAll<HTMLElement>('main '+selector.split(',').join(',main ')+',.persistent-ball .ball-canvas,.site-header nav a,.preferences button,.visit-memory>span,.visit-memory>a,.visit-memory>button,.blame-banner>span,.blame-banner>button'));
 const candidates=selected.filter(el=>{
  if(el.closest('[hidden],.sr-only,.build-ink,.build-cursor')||el===brand||el.classList.contains('portrait-wrap'))return false;
  if(el.matches('.portrait')){const alternate=el.parentElement?.querySelector<HTMLImageElement>('.portrait-son[data-visible=true],.portrait-selected[data-visible=true]');if(alternate&&getComputedStyle(alternate).visibility==='visible'&&getComputedStyle(alternate).display!=='none'&&Number(getComputedStyle(alternate).opacity)>0)return false;}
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
   const d=Number(original.dataset.ballDiameter)||2*Math.min(r.width*.345,r.height*.44);
   if(d>8&&d<=Math.min(r.width,r.height)){crop={x:(Number(original.dataset.ballCenterX)||r.width/2)-d/2,y:(Number(original.dataset.ballCenterY)||r.height*.49)-d/2,w:d,h:d};r=new DOMRect(r.left+crop.x,r.top+crop.y,d,d);}
  }
  const appendPiece=(el:HTMLElement,rect:DOMRect,circle=false)=>{
   const width=Math.max(3,Math.min(w-2,rect.width)),height=Math.max(3,rect.height),left=clamp(rect.left,1,Math.max(1,w-width-1)),top=rect.top+scroll0;
   const i=pieces.length;
   Object.assign(el.style,{width:width+'px',height:height+'px',margin:'0',boxSizing:'border-box',overflow:'hidden',position:'absolute',left:'0',top:'0',pointerEvents:'auto',transformOrigin:'50% 50%'});
   el.setAttribute('aria-hidden','true');el.dataset.originalX=String(left);el.dataset.originalY=String(top);el.dataset.originalWidth=String(rect.width);el.dataset.originalHeight=String(rect.height);el.dataset.offscreen=String(rect.bottom<=0||rect.top>=h);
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
   const ctx=c.getContext('2d');const surface=original.closest('.persistent-ball')?unmaskedBall(original):original;if(crop)ctx?.drawImage(surface,crop.x*sx,crop.y*sy,crop.w*sx,crop.h*sy,0,0,c.width,c.height);else ctx?.drawImage(surface,0,0);
   c.style.cssText='width:100%;height:100%;display:block';el.append(c);if(original.closest('.persistent-ball')){el.style.opacity=getComputedStyle(original.closest('.persistent-ball')!).opacity;requestAnimationFrame(()=>{el.style.opacity='1';});}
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
 for(const original of document.querySelectorAll<HTMLElement>('main .content-section,main .record,main .publication,.site-header')){const r=original.getBoundingClientRect(),cs=getComputedStyle(original);if(!r.width||!r.height||original.closest('[hidden]'))continue;for(const side of ['top','bottom'] as const){const bw=parseFloat(cs.getPropertyValue('border-'+side+'-width'));if(!bw||cs.getPropertyValue('border-'+side+'-style')==='none')continue;const el=document.createElement('div');el.className='gravity-piece gravity-rule';el.dataset.source='divider';el.setAttribute('aria-hidden','true');el.style.cssText='position:absolute;left:0;top:0;width:'+r.width+'px;height:3px;border-top:'+bw+'px '+cs.getPropertyValue('border-'+side+'-style')+' '+cs.getPropertyValue('border-'+side+'-color');const y=(side==='top'?r.top:r.bottom)-bw/2+scroll0;el.dataset.originalX=String(r.left);el.dataset.originalY=String(y);const p:Piece={el,x:r.left,y,w:Math.min(w-2,r.width),h:3,vx:0,vy:0,angle:0,omega:.05,x0:r.left,y0:y,agent:owner(original)};layer.append(el);pieces.push(p);}}
 if(!pieces.length&&mode!=='zero'){for(const key of ['footer-width','footer-padding','footer-wrap','footer-align','terminal-flex','terminal-width'])root.style.removeProperty('--gravity-'+key);root.style.removeProperty('--gravity-footer-space');root.style.removeProperty('--gravity-footer-locked');root.style.removeProperty('--gravity-transcript-height');delete root.dataset.gravityHadOutput;return {dispose:()=>{},setMode:()=>{},restore:reset};}
 const bar=document.createElement('div');bar.className='gravity-bar';
 const label=document.createElement('span'),btn=document.createElement('button'),tiltBtn=document.createElement('button'),acts=document.createElement('span');
 const select=document.createElement('select');select.className='gravity-mode';select.setAttribute('aria-label',zh?'重力模式':'Gravity mode');
 const modeNames={earth:zh?'地球':'Earth',moon:zh?'月球':'Moon',zero:zh?'零重力':'Zero',reverse:zh?'澳洲 / AUS':'Australia / AUS'};
 for(const m of gravityModes){const option=document.createElement('option');option.value=m;option.textContent=modeNames[m];select.append(option);}select.value=mode;
 label.setAttribute('role','status');label.textContent=(mode==='reverse'?'AUS · ':'')+'g = '+gravityLabel[mode];label.title=zh?'拖曳物件可施力；場景不可手動捲動。':'Throw pieces; the scene cannot be manually scrolled.';
 btn.type='button';btn.textContent=zh?'[ 還原 ]':'[ reset ]';btn.setAttribute('aria-label',zh?'還原頁面':'Reset page');
 const canTilt=canUseTilt();
 tiltBtn.type='button';tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';tiltBtn.setAttribute('aria-pressed','false');tiltBtn.setAttribute('aria-label',zh?'用手機傾斜控制重力':'Control gravity by tilting the phone');
 acts.className='gravity-acts';acts.append(select);if(canTilt)acts.append(tiltBtn);acts.append(btn);bar.append(label,acts);
 if(reduced)bar.style.animation='none';
 document.body.append(layer,bar);const barH=bar.offsetHeight;
 // The floor is at the end of the document, not at the current scroll position.
 const ceiling=0,floor=Math.max(1,originalDocumentHeight),worldH=originalDocumentHeight;
 let dockHeight=barH+footerOriginalHeight,camera=scroll0;
 const oldOverflow=document.body.style.overflow,oldRootOverflow=root.style.overflow,oldOverscroll=root.style.overscrollBehavior,oldGutter=root.style.scrollbarGutter,oldMinHeight=root.style.minHeight;
 root.style.minHeight=originalDocumentHeight+'px';
 if(innerWidth>root.clientWidth)root.style.scrollbarGutter='stable';
 document.body.style.overflow='hidden';root.style.overflow='hidden';root.style.overscrollBehavior='none';root.dataset.gravity=mode;dock.enter();
 const lockScroll=()=>{if(disposed)return;const v=terminalViewport();const editing=footer?.contains(document.activeElement)&&document.activeElement?.matches('input,textarea,[contenteditable]');
  // Native keyboard panning may temporarily move the document. The physics
  // camera stays at scroll0; do not fight Safari's focused-input adjustment.
  if(matchMedia('(pointer:coarse)').matches&&editing&&(v.bottom>1||v.top>1||innerHeight<h-1))return;
  const limit=Math.max(0,root.scrollHeight-root.clientHeight),target=Math.min(scroll0,limit);if(Math.abs(scrollY-target)>.5||scrollX!==0)window.scrollTo({left:0,top:target,behavior:'instant'});};
 const sim=new GravitySimulation(pieces,w,floor,ceiling);
 layer.dataset.pieces=String(pieces.length);layer.dataset.offscreen=String(pieces.filter(p=>p.el.dataset.offscreen==='true').length);layer.dataset.worldHeight=String(worldH);
 let g=acceleration[mode],frame=0,last=0,acc=0,leaving=false,disposed=false,suspended=false,gy=reduced?g:0,gx=0,tiltOn=false,onTilt:((e:DeviceOrientationEvent)=>void)|null=null,tiltTimeout=0;
 let tiltX=0,tiltY=1,permissionRequest=0,tiltHasSample=false;
 window.addEventListener('scroll',lockScroll,{passive:true});
 const dockLayout=()=>{syncTerminalViewport();const footerHeight=footer?.offsetHeight??0;dockHeight=bar.offsetHeight+footerHeight;root.style.setProperty('--gravity-footer-height',footerHeight+'px');lockScroll();};
 let dockFrame=0;const scheduleDock=()=>{if(!dockFrame)dockFrame=requestAnimationFrame(()=>{dockFrame=0;if(!disposed)dockLayout();});};
 const dockObserver=new ResizeObserver(scheduleDock);if(footer)dockObserver.observe(footer);dockObserver.observe(bar);window.visualViewport?.addEventListener('resize',scheduleDock);window.visualViewport?.addEventListener('scroll',scheduleDock);footer?.addEventListener('focusin',scheduleDock);footer?.addEventListener('focusout',scheduleDock);dockLayout();
 const rendered=new WeakMap<Piece,string>();
 let drag:{p:Piece|null;id:number;x:number;y:number;t:number;vx:number;vy:number}|null=null;
 const ball=pieces.find(p=>p.el.dataset.source==='ball-canvas'),sourceBall=document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas');
 let orbitRoot:ReturnType<typeof createRoot>|null=null,orbitHolder:HTMLDivElement|null=null,orbitMotion:OrbitTransition|null=null,orbitActive=false,orbitTarget=false,orbitState=canvasBallState(sourceBall),orbitPainted=false;
 let requestedOrbit:OrbitGeometry|null=null,awaitingOrbitPaint=false;
 const targetOrbit=()=>{const r=layer.getBoundingClientRect(),v=window.visualViewport,top=(v?.offsetTop??0)-r.top,left=(v?.offsetLeft??0)-r.left,header=Math.max(bar.getBoundingClientRect().bottom,document.querySelector('.brand')?.getBoundingClientRect().bottom??0)-r.top,dock=(v?.offsetTop??0)+(v?.height??innerHeight)-(footer?.offsetHeight??0)-r.top;return orbitTargetBox(left,top,v?.width??innerWidth,v?.height??innerHeight,header,dock);};
 const geometry:OrbitGeometry={x:ball?ball.x+ball.w/2:w/2,y:ball?ball.y-camera+ball.h/2:h/2,radius:ball?ball.w/2:Math.min(w,h)*.22,ring:0};
 const showOrbit=(show:boolean)=>{
  if(!ball||show===orbitTarget&&orbitActive===show)return;
  const now=performance.now();if(orbitMotion)Object.assign(geometry,orbitFrame(orbitMotion,now));
  orbitTarget=show;
  if(show&&!orbitActive){if(drag?.p===ball){sim.release();drag=null;}
   Object.assign(geometry,{x:ball.x+ball.w/2,y:ball.y-camera+ball.h/2,radius:ball.w/2,ring:0});
   orbitState=rotateScreen(orbitState,ball.angle??0,ball.omega??0);sim.detach(ball);orbitActive=true;orbitPainted=false;awaitingOrbitPaint=true;ball.el.dataset.orbitHeld='true';
   orbitHolder=document.createElement('div');orbitHolder.className='gravity-orbit gravity-orbit-continuous';orbitHolder.dataset.active='true';orbitHolder.dataset.painted='false';const holder=orbitHolder;holder.style.opacity=getComputedStyle(ball.el).opacity;requestAnimationFrame(()=>{holder.style.opacity='';});layer.append(orbitHolder);
   orbitRoot=createRoot(orbitHolder);
   orbitRoot.render(createElement(EightBall,{lang:zh?'zh':'en',orbital:true,orbitGeometry:geometry,orbitState,orbitGlyphSize:Number(sourceBall?.dataset.gridSize)||undefined,orbitSourceRadius:ball.w/2}));
  }
  if(!orbitActive)return;
  const next:OrbitGeometry=show?targetOrbit():{x:geometry.x,y:geometry.y,radius:ball.w/2,ring:0};
  requestedOrbit=show?next:null;
  orbitMotion={from:{...geometry},to:next,start:now,duration:reduced?1:show?1250:650};
 };
 const updateOrbit=(now:number)=>{
  if(!orbitActive||!ball)return;
  const paintedCanvas=orbitHolder?.querySelector<HTMLCanvasElement>('canvas');
  if(awaitingOrbitPaint){if(!paintedCanvas?.dataset.ballDiameter)return;awaitingOrbitPaint=false;orbitPainted=true;ball.el.dataset.orbitCovered='true';if(orbitMotion)orbitMotion.start=now;}
  if(orbitTarget&&!leaving){const target=targetOrbit(),prior=requestedOrbit;if(!prior||Math.abs(target.x-prior.x)+Math.abs(target.y-prior.y)+Math.abs(target.radius-prior.radius)>3){requestedOrbit=target;orbitMotion={from:{...geometry},to:target,start:now,duration:reduced?1:420};}}
  if(orbitMotion){Object.assign(geometry,orbitFrame(orbitMotion,now));if(now>=orbitMotion.start+orbitMotion.duration)orbitMotion=null;}
  // The rigid body and rendered ball share the same continuous position.
  ball.x=geometry.x-ball.w/2;ball.y=camera+geometry.y-ball.h/2;ball.angle=0;ball.vx=ball.vy=ball.omega=0;
  const c=orbitHolder?.querySelector<HTMLCanvasElement>('canvas');
  if(orbitHolder){orbitHolder.dataset.ring=geometry.ring.toFixed(3);orbitHolder.dataset.x=geometry.x.toFixed(2);orbitHolder.dataset.y=geometry.y.toFixed(2);orbitHolder.dataset.radius=geometry.radius.toFixed(2);const displayX=Number(c?.dataset.ballCenterX),displayY=Number(c?.dataset.ballCenterY);const ringExtent=Number(c?.dataset.ringExtent)||geometry.radius*(1+.78*geometry.ring);orbitHolder.style.clipPath='circle('+Math.max(1,ringExtent+12)+'px at '+(Number.isFinite(displayX)?displayX:geometry.x)+'px '+(Number.isFinite(displayY)?displayY:geometry.y)+'px)';orbitHolder.dataset.phase=orbitMotion?(orbitTarget?'enter':'leave'):'settled';orbitHolder.dataset.painted=String(orbitPainted);}
  if(!orbitTarget&&!orbitMotion){
   // Wait for the renderer's final matching-size frame, not the preceding
   // animation frame. The ring must be gone before it becomes a rigid body.
   if(c&&(Math.abs(Number(c.dataset.ballDiameter)/2-geometry.radius)>1||Number(c.dataset.ringTyped)>0))return;
   if(c){orbitState=canvasBallState(c);ball.omega=orbitState.spin[2];const image=ball.el.querySelector('canvas'),r=c.getBoundingClientRect(),sx=c.width/Math.max(1,r.width),sy=c.height/Math.max(1,r.height);if(image){const cx=Number(c.dataset.ballCenterX)||geometry.x,cy=Number(c.dataset.ballCenterY)||geometry.y,rad=Number(c.dataset.ballDiameter)/2||geometry.radius;const ctx=image.getContext('2d');ctx?.clearRect(0,0,image.width,image.height);ctx?.drawImage(c,(cx-rad)*sx,(cy-rad)*sy,2*rad*sx,2*rad*sy,0,0,image.width,image.height);}}
   orbitRoot?.unmount();orbitHolder?.remove();orbitRoot=null;orbitHolder=null;orbitActive=false;orbitPainted=false;requestedOrbit=null;delete ball.el.dataset.orbitHeld;delete ball.el.dataset.orbitCovered;sim.attach(ball);
  }
 };
 showOrbit(mode==='zero');
 const draw=()=>{
  let rotated=0,visible=0;for(const p of pieces){
   const angle=p.angle??0,screenY=p.y-camera,extent=Math.hypot(p.w,p.h)/2;
   const shown=screenY+p.h/2+extent>=-12&&screenY+p.h/2-extent<=h+12;
   const transform=shown?'translate3d('+p.x.toFixed(2)+'px,'+screenY.toFixed(2)+'px,0) rotate('+angle.toFixed(5)+'rad)':'hidden';if(shown)visible++;if(rendered.get(p)!==transform){rendered.set(p,transform);p.el.style.visibility=shown?'visible':'hidden';if(shown)p.el.style.transform=transform;p.el.dataset.angle=angle.toFixed(4);}if(Math.abs(Math.sin(angle))>.045)rotated++;
  }
  layer.dataset.rotated=String(rotated);layer.dataset.visiblePieces=String(visible);layer.dataset.documentHeight=String(root.scrollHeight);layer.dataset.camera=camera.toFixed(1);layer.dataset.gravityY=gy.toFixed(2);layer.dataset.gravityX=gx.toFixed(2);layer.dataset.mode=mode;layer.dataset.floor=String(floor);layer.dataset.ceiling=String(ceiling);
 };
 if(reduced&&g){const steps=Math.min(1200,Math.ceil((Math.sqrt(2*worldH/Math.abs(g))+2.5)*120));for(let i=0;i<steps;i++)sim.step(1/120,g);}
 draw();
 function tick(now:number){
  if(document.hidden||suspended){last=0;acc=0;frame=requestAnimationFrame(tick);return;}
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;
  const useTilt=tiltOn&&tiltHasSample,magnitude=mode==='zero'&&useTilt?500:Math.abs(g),sign=g<0?-1:1;
  const tx=useTilt?tiltX*magnitude*sign:0,ty=useTilt?tiltY*magnitude*sign:g;
  while(acc>=1/120){const oldY=gy,oldX=gx;gy=approachGravity(gy,ty,1/120,reduced);gx=approachGravity(gx,tx,1/120,reduced);if(Math.abs(gy-oldY)+Math.abs(gx-oldX)>1)sim.wake();sim.step(1/120,gy,gx);acc-=1/120;}
  updateOrbit(now);
  draw();frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 const down=(e:PointerEvent)=>{
  if(leaving||suspended||drag||e.button!==0||!e.isPrimary||(e.target as Element)?.closest('.gravity-orbit'))return;
  const p=pieces.find(v=>v.el===e.target||v.el.contains(e.target as Node))??null;
  e.preventDefault();if(!p||p.el.dataset.orbitHeld==='true')return;drag={p,id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),vx:0,vy:0};
  if(p)sim.hold(p,e.clientX,e.clientY+camera);layer.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent)=>{
  if(!drag||e.pointerId!==drag.id)return;const now=performance.now(),dt=Math.max(.008,(now-drag.t)/1000),dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.vx=drag.vx*.3+dx/dt*.7;drag.vy=drag.vy*.3+dy/dt*.7;
  if(drag.p)sim.move(clamp(e.clientX,0,w),clamp(e.clientY+camera,ceiling,floor));
  drag.x=e.clientX;drag.y=e.clientY;drag.t=now;
 };
 const up=(e:PointerEvent)=>{if(!drag||e.pointerId!==drag.id)return;const fling=performance.now()-drag.t<110&&e.type==='pointerup';sim.release(fling?drag.vx:undefined,fling?drag.vy:undefined);drag=null;};
 const output=(e:Event)=>{const message=(e as CustomEvent<string>).detail;if(message){label.textContent=message.replace(/\s+/g,' ');label.title=message;label.setAttribute('aria-label',message);}};window.addEventListener('portfolio-gravity-output',output);
 const wheel=(e:WheelEvent)=>{if(!suspended&&e.cancelable)e.preventDefault();};
 const touchScroll=(e:TouchEvent)=>{if(!suspended&&e.cancelable&&!(e.target instanceof Element&&e.target.closest('select,input,textarea')))e.preventDefault();};
 const leave=()=>{
  if(leaving||disposed||suspended)return;leaving=true;root.dataset.gravityLeave='';window.dispatchEvent(new Event('portfolio-gravity-repairing'));if(reduced){if(ball){const c=orbitHolder?.querySelector<HTMLCanvasElement>('canvas');restoreBallState(c?canvasBallState(c):rotateScreen(orbitState,ball.angle??0,0));}reset();return;}
  cancelAnimationFrame(frame);drag=null;sim.release();tiltStop();gy=gx=0;layer.style.pointerEvents='none';root.dataset.gravityLeave='';select.disabled=true;tiltBtn.disabled=true;btn.disabled=true;
  let restoredPose=false;
  const beginRepair=()=>{if(ball){/* Repair already animates the rigid body's screen angle to zero. Do not bake that discarded angle into the restored texture. */orbitState.spin=[0,0,0];restoredPose=true;}layer.classList.add('out');
  const cam0=camera,t0=performance.now(),plan=planRepair(pieces,camera,Math.max(120,h-dockHeight),w);
  const labelFor=(agent:RepairAgent)=>agentLabel(agent,zh?'zh':'en');
  const arrow=()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 16 20');svg.setAttribute('width','13');svg.setAttribute('height','16');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z');path.setAttribute('fill','currentColor');path.setAttribute('stroke','var(--paper)');path.setAttribute('stroke-width','1');svg.append(path);return svg;};
  const handNodes=new Map<string,HTMLElement>();
  const cursors=new Map(repairAgents.map(agent=>{
   const cursor=document.createElement('span');cursor.className='gravity-repair-cursor build-cursor build-'+agent;cursor.dataset.agent=agent;cursor.setAttribute('aria-hidden','true');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 16 20');svg.setAttribute('width','13');svg.setAttribute('height','16');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z');path.setAttribute('fill','currentColor');path.setAttribute('stroke','var(--paper)');path.setAttribute('stroke-width','1');svg.append(path);
   const caption=document.createElement('b');caption.textContent=labelFor(agent);cursor.append(svg,caption);layer.append(cursor);return [agent,{cursor,caption}] as const;
  }));
  layer.dataset.repair='active';layer.dataset.restored='0';
  const step=(now:number)=>{
   if(disposed)return;const time=Math.min(plan.total,now-t0),q=time/plan.total;
   camera=cam0+(scroll0-cam0)*ease(q);const state=plan.step(time);draw();
   const selected=new Set([...state.cursors,...state.hands].flatMap(c=>c.members??[]));for(const p of pieces){if(selected.has(p))p.el.dataset.repairSelected=p.agent;else delete p.el.dataset.repairSelected;}
   layer.dataset.restored=String(state.restored);label.textContent=(zh?'重組 ':'repair ')+state.restored+'/'+pieces.length;
   for(const data of state.cursors){const item=cursors.get(data.agent)!;const x=data.point.x,y=data.point.y-camera,edge=y<barH?'up':y>innerHeight-dockHeight?'down':'';
    item.cursor.dataset.phase=data.phase;item.cursor.dataset.edge=edge;item.cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';item.cursor.style.visibility=data.phase==='done'?'hidden':'visible';item.caption.textContent=labelFor(data.agent)+(edge?(edge==='up'?' ↑':' ↓'):'')+(data.hands>1?' ×'+data.hands:'');
    item.cursor.title=data.phase+' · '+(data.members?.[0]?.el.dataset.source??'');}
   for(const data of state.hands){const key=data.agent+data.hand;let hand=handNodes.get(key);if(!hand){const node=document.createElement('span');node.className='gravity-repair-hand build-cursor build-'+data.agent;node.setAttribute('aria-hidden','true');node.append(arrow());layer.append(node);hand=node;handNodes.set(key,hand);}
    const y=data.point.y-camera;hand.dataset.phase=data.phase;hand.style.transform='translate3d('+data.point.x+'px,'+y+'px,0)';hand.style.visibility=data.phase==='done'?'hidden':'visible';}
   if(state.done){if(restoredPose){restoreBallState(orbitState);
    if(root.dataset.sceneHandoff&&ball&&sourceBall){const image=ball.el.querySelector('canvas'),rect=sourceBall.getBoundingClientRect(),cx=Number(sourceBall.dataset.ballCenterX),cy=Number(sourceBall.dataset.ballCenterY),diameter=Number(sourceBall.dataset.ballDiameter),sx=sourceBall.width/Math.max(1,rect.width),sy=sourceBall.height/Math.max(1,rect.height);const ctx=sourceBall.getContext('2d');if(image&&ctx&&diameter>0&&Number.isFinite(cx+cy)){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,sourceBall.width,sourceBall.height);ctx.drawImage(image,(cx-diameter/2)*sx,(cy-diameter/2)*sy,diameter*sx,diameter*sy);ctx.restore();sourceBall.dataset.q=orbitState.q.join(',');}}
   }layer.dataset.repair='complete';layer.dataset.repairExact=String(pieces.every(p=>p.x===p.x0&&p.y===p.y0&&p.angle===0));dock.restore(()=>{frame=requestAnimationFrame(()=>reset());});}else frame=requestAnimationFrame(step);
  };frame=requestAnimationFrame(step);
  };
  if(orbitActive){showOrbit(false);const collapse=(now:number)=>{if(disposed)return;updateOrbit(now);draw();if(orbitActive)frame=requestAnimationFrame(collapse);else beginRepair();};frame=requestAnimationFrame(collapse);}else beginRepair();
 };
 btn.addEventListener('click',leave);
 const tiltStop=()=>{permissionRequest++;clearTimeout(tiltTimeout);tiltBtn.disabled=false;tiltBtn.dataset.state='off';if(onTilt)removeEventListener('deviceorientation',onTilt);onTilt=null;tiltOn=false;tiltHasSample=false;tiltX=0;tiltY=1;tiltBtn.setAttribute('aria-pressed','false');tiltBtn.textContent=zh?'[ 傾斜 ]':'[ tilt ]';};
 const tiltStart=()=>{
  if(tiltOn||disposed||leaving)return;
  let got=false,sr=0,sd=1;
  onTilt=(e:DeviceOrientationEvent)=>{
   if(e.beta==null||e.gamma==null||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;got=true;tiltHasSample=true;
   const b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180,x=Math.cos(b)*Math.sin(c),y=-Math.sin(b);
   const legacy=(window as Window&{orientation?:number}).orientation;const a=((screen.orientation?.angle??legacy??0)%360+360)%360;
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
 const setMode=(next:GravityMode)=>{if(leaving||disposed||suspended||next===mode||!gravityModes.includes(next))return;mode=next;g=acceleration[next];root.dataset.gravity=mode;select.value=mode;label.textContent=(mode==='reverse'?'AUS · ':'')+'g = '+gravityLabel[mode];sim.wake();showOrbit(mode==='zero');if(reduced){gy=g;gx=0;}draw();};
 select.addEventListener('change',()=>setMode(select.value as GravityMode));
 // Billiards borrows only the ball; the original simulation remains alive,
 // frozen at its exact body coordinates, velocities, orbit geometry and mode.
 let poolProxy:HTMLCanvasElement|null=null;
 const lendBall=(event:Event)=>{
  if(leaving||disposed||suspended||!ball)return;
  const accept=(event as CustomEvent<{accept:(canvas:HTMLCanvasElement,resume:()=>void)=>void}>).detail?.accept;
  if(!accept)return;
  let canvas=orbitPainted?orbitHolder?.querySelector<HTMLCanvasElement>('canvas')??null:null;
  if(!canvas){
   const image=ball.el.querySelector('canvas');if(!image)return;
   const proxy=document.createElement('canvas');proxy.width=image.width;proxy.height=image.height;
   const ctx=proxy.getContext('2d');if(!ctx)return;
   const angle=ball.angle??0;ctx.translate(proxy.width/2,proxy.height/2);ctx.rotate(angle);ctx.drawImage(image,-proxy.width/2,-proxy.height/2);
   const state=rotateScreen(orbitState,angle,ball.omega??0);
   proxy.dataset.q=state.q.join(',');proxy.dataset.spinVector=state.spin.join(',');proxy.dataset.answer=state.answer===null?'':String(state.answer);
   proxy.dataset.ballDiameter=String(ball.w);proxy.dataset.ballCenterX=String(ball.w/2);proxy.dataset.ballCenterY=String(ball.h/2);
   const surface=readSurface(sourceBall);if(surface)rememberSurface(proxy,surface);
   proxy.style.cssText='position:absolute;left:'+ball.x+'px;top:'+(ball.y-camera)+'px;width:'+ball.w+'px;height:'+ball.h+'px;opacity:0;pointer-events:none';
   layer.append(proxy);poolProxy=proxy;canvas=proxy;
  }
  if(drag){sim.release();drag=null;}
  const at=performance.now();suspended=true;root.dataset.gravitySuspended='true';layer.dataset.suspended='true';
  accept(canvas,()=>{if(disposed||!suspended)return;poolProxy?.remove();poolProxy=null;if(orbitMotion)orbitMotion.start+=performance.now()-at;last=0;acc=0;delete root.dataset.gravitySuspended;delete layer.dataset.suspended;suspended=false;scheduleDock();});
 };
 window.addEventListener('portfolio-gravity-pool',lendBall);
 const key=(e:KeyboardEvent)=>{if(suspended||root.dataset.secretScene)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();leave();return;}if(!(e.target instanceof HTMLElement&&e.target.closest('.gravity-bar,.gravity-orbit,.site-footer'))&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)){e.preventDefault();}};
 layer.addEventListener('pointerdown',down);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',up);layer.addEventListener('lostpointercapture',up);window.addEventListener('wheel',wheel,{passive:false,capture:true});window.addEventListener('touchmove',touchScroll,{passive:false,capture:true});
 window.addEventListener('keydown',key,true);const resize=()=>{if(suspended){dockLayout();return;}if(innerWidth!==w||!matchMedia('(pointer:coarse)').matches)reset();else{dockLayout();scheduleDock();}};window.addEventListener('resize',resize);window.addEventListener('hashchange',leave);
 return {setMode,restore:leave,dispose:()=>{if(ball&&!leaving){const c=orbitHolder?.querySelector<HTMLCanvasElement>('canvas');restoreBallState(c?canvasBallState(c):rotateScreen(orbitState,ball.angle??0,0));}disposed=true;window.removeEventListener('portfolio-gravity-pool',lendBall);delete root.dataset.gravitySuspended;poolProxy?.remove();dock.dispose();cancelAnimationFrame(dockFrame);dockObserver.disconnect();window.visualViewport?.removeEventListener('resize',scheduleDock);window.visualViewport?.removeEventListener('scroll',scheduleDock);footer?.removeEventListener('focusin',scheduleDock);footer?.removeEventListener('focusout',scheduleDock);root.style.removeProperty('--gravity-footer-space');root.style.removeProperty('--gravity-footer-locked');root.style.removeProperty('--gravity-transcript-height');delete root.dataset.gravityHadOutput;root.style.scrollbarGutter=oldGutter;root.style.minHeight=oldMinHeight;for(const key of ['footer-width','footer-padding','footer-wrap','footer-align','terminal-flex','terminal-width'])root.style.removeProperty('--gravity-'+key);root.style.removeProperty('--gravity-footer-height');tiltStop();cancelAnimationFrame(frame);sim.dispose();orbitRoot?.unmount();layer.remove();bar.remove();document.body.style.overflow=oldOverflow;root.style.overflow=oldRootOverflow;root.style.overscrollBehavior=oldOverscroll;window.removeEventListener('scroll',lockScroll);window.removeEventListener('portfolio-gravity-output',output);window.removeEventListener('wheel',wheel,true);window.removeEventListener('touchmove',touchScroll,true);delete root.dataset.gravity;requestAnimationFrame(()=>{if(location.hash!==route0)return;window.scrollTo({top:scroll0,behavior:'instant'});if(!root.dataset.sceneHandoff&&priorFocus?.isConnected&&!(matchMedia('(pointer: coarse)').matches&&priorFocus.matches('input,textarea')))priorFocus.focus({preventScroll:true});});delete root.dataset.gravityHeader;delete root.dataset.gravityLeave;window.removeEventListener('keydown',key,true);window.removeEventListener('resize',resize);window.removeEventListener('hashchange',leave);}};
}
