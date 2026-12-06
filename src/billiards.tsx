import {identity} from './ball-geometry.js';
import {captureSceneAssembly} from './route-assembly.js';
import {protectedRects} from './trace-protection.js';
import {canvasBallState} from './ball-state.js';
import {prepareBallReturn,unmaskedBall} from './ball-composite.js';
import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {armPortrait} from './portrait-memory.js';
import {W,H,R,POCKET,pockets,railOpen,rack,shoot,step,place,canPlace,remaining,computerShot,computerPlacement,serializeMatch,deserializeMatch,firstContact,type Match} from './billiards-engine.js';
import {tableLayout,projected,toScreen,toTable,aimAt,type Camera} from './billiards-camera.js';
import {poolPoseProgress,poolTransitionPose,zoomFocus,type Focus} from './billiards-transition.js';
import {readSurface,drawSurface,drawTransitionSphere,drawOrbitRibbon,type AsciiSurface} from './ascii-snapshot.js';
type Lang='en'|'zh';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const ease=(x:number)=>1-Math.pow(1-clamp(x,0,1),4);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const saveKey='eric_pool_v1';
function readGame(){try{return deserializeMatch(localStorage.getItem(saveKey));}catch{return null;}}
function writeGame(m:Match){try{localStorage.setItem(saveKey,serializeMatch(m));}catch{/* local persistence optional */}}
function readAim(){try{const v=JSON.parse(localStorage.getItem(saveKey+':aim')??'null');if(v&&[v.angle,v.power,v.x,v.y].every(Number.isFinite)&&v.power>=.04&&v.power<=1)return {angle:v.angle,power:v.power,x:v.x,y:v.y};}catch{}return {angle:0,power:.72,x:220,y:250};}
function soloPreference(){try{return localStorage.getItem(saveKey+':mode')!=='local';}catch{return true;}}
export function Billiards({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:()=>void}){
 const [initialMatch]=useState(()=>readGame()??rack());const canvas=useRef<HTMLCanvasElement>(null),match=useRef<Match>(initialMatch),aim=useRef(readAim()),drag=useRef<{x:number;y:number;angle:number;id:number;touch:boolean}|null>(null);
 const [,setVersion]=useState(0),[power,setPower]=useState(aim.current.power),[closing,setClosing]=useState(false),[solo,setSolo]=useState(soloPreference),[ready,setReady]=useState(false),[touchUI,setTouchUI]=useState(()=>(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<=1024));
 const readyRef=useRef(false);
 useEffect(()=>{const media=matchMedia('(pointer: coarse)');const sync=()=>setTouchUI(media.matches||navigator.maxTouchPoints>0&&innerWidth<=1024);media.addEventListener('change',sync);window.addEventListener('resize',sync);return()=>{media.removeEventListener('change',sync);window.removeEventListener('resize',sync);};},[]);
 const cpu=useRef(solo),cpuAt=useRef(0);cpu.current=solo;
 const pendingShot=useRef<{at:number;angle:number;power:number}|null>(null),rackFrom=useRef<{at:number;balls:Match['balls']}|null>(null),holdTimer=useRef(0);
 const [stroking,setStroking]=useState(false),[racking,setRacking]=useState(false);
 const startShot=(angle:number,power:number)=>{if(pendingShot.current||rackFrom.current)return;pendingShot.current={at:performance.now(),angle,power};setStroking(true);};
 const save=()=>{writeGame(match.current);try{localStorage.setItem(saveKey+':aim',JSON.stringify(aim.current));}catch{}};
 useEffect(()=>{window.addEventListener('pagehide',save);return()=>{window.removeEventListener('pagehide',save);clearTimeout(holdTimer.current);save();};},[]);
 const closeRef=useRef(false),callback=useRef(onClose);callback.current=onClose;
 const sourceImage=useRef<{canvas:HTMLCanvasElement;rect:DOMRect;focus:Focus;surface?:AsciiSurface;extent:number;opacity:number}|null>(null);
 const transitionCanvas=useRef<HTMLCanvasElement>(null),sceneRef=useRef<HTMLDivElement>(null);
 const frameGeometry=useRef<Camera>({scale:1,x:0,y:0,vertical:false});
 const update=()=>setVersion(v=>v+1);const m=match.current;
 const zh=lang==='zh',t=(en:string,cn:string)=>zh?cn:en;
 const close=()=>{if(closeRef.current)return;drag.current=null;clearTimeout(holdTimer.current);closeRef.current=true;setClosing(true);};
 useLayoutEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};window.addEventListener('keydown',h,true);window.addEventListener('portfolio-scene-close',close);return()=>{window.removeEventListener('keydown',h,true);window.removeEventListener('portfolio-scene-close',close);};},[]);
 useLayoutEffect(()=>{
  const c=canvas.current,overlay=transitionCanvas.current,scene=sceneRef.current;if(!c||!overlay||!scene)return;
  const gameCtx=c.getContext('2d'),transitionCtx=overlay.getContext('2d');if(!gameCtx||!transitionCtx)return;
  const destination=canvasBallState(source),returnLayer=document.createElement('canvas'),returnCtx=returnLayer.getContext('2d');
  if(source&&source.width&&source.height){const rect=source.getBoundingClientRect(),radius=Number(source.dataset.ballDiameter)/2||Math.min(rect.width*.345,rect.height*.44),x=Number(source.dataset.ballCenterX)||rect.width/2,y=Number(source.dataset.ballCenterY)||rect.height*.49;
   const copy=document.createElement('canvas'),sx=source.width/Math.max(1,rect.width),sy=source.height/Math.max(1,rect.height);
   const surface=readSurface(source),extent=Math.max(radius,Number(source.dataset.ringExtent)||radius)+(surface?.size??8);
   copy.width=Math.ceil(extent*2*sx);copy.height=Math.ceil(extent*2*sy);
   copy.getContext('2d')?.drawImage(unmaskedBall(source),(x-extent)*sx,(y-extent)*sy,2*extent*sx,2*extent*sy,0,0,copy.width,copy.height);
   const holder=source.closest<HTMLElement>('.persistent-ball'),opacity=holder?Number(getComputedStyle(holder).opacity):1;
   sourceImage.current={canvas:copy,rect,focus:{x,y,radius},surface,extent,opacity:Number.isFinite(opacity)?opacity:1};
  }
  const assembly=captureSceneAssembly(scene);const gravityOrigin=!!document.documentElement.dataset.gravitySuspended;
  let raf=0,last=0,acc=0,clock=0,out=-1,outStart=1,lastProgress=0,prev='',savedAt=0,paintKey='',light=0;const drops=new Map<number,{x:number;y:number;at:number;pocket:number}>();const knownDown=new Set(match.current.balls.filter(b=>b.down).map(b=>b.id));const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now:number){
   raf=requestAnimationFrame(draw);if(!c||!overlay||!scene||!gameCtx||!transitionCtx)return;if(document.hidden){last=0;return;}
   clock+=last?Math.min(50,now-last):0;
   if(closeRef.current&&out<0){out=clock;outStart=lastProgress;pendingShot.current=null;save();}
   const dur=reduced.matches?1:2200,exiting=out>=0,exitDuration=reduced.matches?1:2800,elapsed=exiting?outStart*(1-clamp((clock-out)/Math.max(1,exitDuration*outStart),0,1)):clamp(clock/dur,0,1);lastProgress=elapsed;
   const transitioning=elapsed<1||exiting,target=transitioning?overlay:c,ctx=transitioning?transitionCtx:gameCtx;
   const r=target.getBoundingClientRect(),poolRect=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
   if(target.width!==Math.round(r.width*dpr)||target.height!==Math.round(r.height*dpr)){target.width=Math.round(r.width*dpr);target.height=Math.round(r.height*dpr);}
   const w=r.width,h=r.height,style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink').trim(),paper=style.getPropertyValue('--paper').trim(),accent=style.getPropertyValue('--accent').trim(),line=style.getPropertyValue('--line').trim();
   
   const vw=window.visualViewport?.width??innerWidth,vh=window.visualViewport?.height??innerHeight;
   const portrait=matchMedia('(orientation: portrait)').matches||vh>vw;
   if(poolRect.width<=0||poolRect.height<=0||w<=0||h<=0){last=now;return;}
   const layout=tableLayout(poolRect.width,poolRect.height,portrait),eight=match.current.balls.find(b=>b.id===8)!,anchor=projected(eight.x,eight.y,layout.vertical);
   if(frameGeometry.current.vertical!==layout.vertical)drag.current=null;
   const original=sourceImage.current,sr=source?.getBoundingClientRect()??original?.rect;
   const home:Focus=original&&sr?{x:sr.left+original.focus.x*sr.width/original.rect.width-r.left,y:sr.top+original.focus.y*sr.height/original.rect.height-r.top,radius:original.focus.radius*Math.min(sr.width/original.rect.width,sr.height/original.rect.height)}:{x:w/2,y:h/2,radius:Math.min(w,h)*.22};
   const table:Focus={x:poolRect.left-r.left+layout.x+anchor.x*layout.scale,y:poolRect.top-r.top+layout.y+anchor.y*layout.scale,radius:R*layout.scale};
   const shotCamera=zoomFocus(elapsed,home,table,w,h),focus=shotCamera.focus,scale=transitioning?focus.radius/R:layout.scale;
   const x=transitioning?focus.x-anchor.x*scale:layout.x,y=transitioning?focus.y-anchor.y*scale:layout.y;
   frameGeometry.current={scale,x,y,vertical:layout.vertical};
   overlay.dataset.active=String(transitioning);scene.dataset.transitioning=String(transitioning);assembly.update(1-shotCamera.backdrop,shotCamera.ui);if(gravityOrigin)document.documentElement.style.setProperty('--gravity-pool-cut',String(shotCamera.backdrop*100)+'%');
   overlay.dataset.progress=elapsed.toFixed(4);overlay.dataset.renderer=original?.surface?'ascii-glyphs':'raster-fallback';overlay.dataset.focusX=(focus.x+r.left).toFixed(2);overlay.dataset.focusY=(focus.y+r.top).toFixed(2);overlay.dataset.focusRadius=focus.radius.toFixed(2);
   overlay.dataset.homeX=(home.x+r.left).toFixed(2);overlay.dataset.homeY=(home.y+r.top).toFixed(2);overlay.dataset.homeRadius=home.radius.toFixed(2);
   overlay.dataset.tableX=(table.x+r.left).toFixed(2);overlay.dataset.tableY=(table.y+r.top).toFixed(2);overlay.dataset.tableRadius=table.radius.toFixed(2);
   const interactive=elapsed===1&&!exiting;
   if(readyRef.current!==interactive){readyRef.current=interactive;setReady(interactive);}
   c.dataset.orientation=layout.vertical?'portrait':'landscape';c.dataset.tableScale=scale.toFixed(4);c.dataset.tableX=x.toFixed(3);c.dataset.tableY=y.toFixed(3);c.dataset.ballDiameter=(2*R*scale).toFixed(2);c.dataset.ready=String(interactive);
   const matchNow=match.current;
   if(rackFrom.current&&now-rackFrom.current.at>=(reduced.matches?0:560)){rackFrom.current=null;setRacking(false);}
   const shot=pendingShot.current;if(shot&&!exiting&&now-shot.at>=(reduced.matches?0:180)){pendingShot.current=null;setStroking(false);if(shoot(matchNow,shot.angle,shot.power)&&(!cpu.current||matchNow.player===0))armPortrait();}
   if(now-savedAt>1000&&matchNow.shots){savedAt=now;save();}
   c.dataset.phase=matchNow.phase;c.dataset.shots=String(matchNow.shots);c.dataset.eight=eight.x+','+eight.y;c.dataset.eightDown=String(eight.down);c.dataset.called=String(matchNow.called);c.dataset.aimAngle=String(aim.current.angle);c.dataset.cue=matchNow.balls[0].x+','+matchNow.balls[0].y;
   if(cpu.current&&!pendingShot.current&&!rackFrom.current&&matchNow.player===1&&elapsed===1&&!exiting&&!document.hidden&&(matchNow.phase==='aim'||matchNow.phase==='place')){
    if(!cpuAt.current)cpuAt.current=now;
    if(matchNow.phase==='place'&&now-cpuAt.current>650){const pos=computerPlacement(matchNow);if(pos)place(matchNow,pos.x,pos.y);cpuAt.current=now;}else if(matchNow.phase==='aim'){const plan=computerShot(matchNow);if(plan){const delta=Math.atan2(Math.sin(plan.angle-aim.current.angle),Math.cos(plan.angle-aim.current.angle));aim.current.angle+=delta*.15;aim.current.power+=(plan.power-aim.current.power)*.13;if(now-cpuAt.current>850){matchNow.called=plan.called;aim.current.angle=plan.angle;aim.current.power=plan.power;setPower(plan.power);startShot(plan.angle,plan.power);cpuAt.current=now;}}}
   }else cpuAt.current=0;
   if(!document.hidden&&elapsed===1&&!exiting){acc+=Math.min(.05,last?(now-last)/1000:0);while(acc>=1/240){step(matchNow,1/240);acc-=1/240;}}else acc=0;last=now;
   for(const b of matchNow.balls){if(b.down&&!knownDown.has(b.id)){const sunk=matchNow.sunk.find(v=>v.id===b.id);if(sunk)drops.set(b.id,{x:b.x,y:b.y,at:now,pocket:sunk.pocket});knownDown.add(b.id);}else if(!b.down){knownDown.delete(b.id);drops.delete(b.id);}}
   const sig=matchNow.phase+matchNow.player+matchNow.message+matchNow.balls.filter(b=>b.down).map(b=>b.id).join(',');if(sig!==prev){prev=sig;setVersion(v=>v+1);}
   const targetLight=document.documentElement.dataset.theme==='dark'?1:0;light=reduced.matches?targetLight:light+(targetLight-light)*.12;if(Math.abs(light-targetLight)<.005)light=targetLight;
   if(reduced.matches||exiting)drops.clear();
   const renderKey=[w,h,dpr,transitioning,elapsed,ink,paper,accent,light,sig,aim.current.angle,aim.current.power,aim.current.x,aim.current.y,matchNow.called,drag.current?.touch].join('|');const animate=elapsed!==1||matchNow.phase==='moving'||!!pendingShot.current||!!rackFrom.current||drops.size>0||cpu.current&&matchNow.player===1&&matchNow.phase!=='end';if(!animate&&renderKey===paintKey)return;paintKey=renderKey;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=paper;ctx.globalAlpha=1;if(transitioning&&shotCamera.backdrop===1)ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
   const font=Math.max(7,Math.min(16,scale*8)),cw=font*.61,ch=font*1.06;
   const screen=(bx:number,by:number)=>toScreen(frameGeometry.current,bx,by);
   const glyph=(g:string,px:number,py:number,col=ink,alpha=1,size=font)=>{ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=alpha;ctx!.fillText(g,px,py);};
   const mark=(g:string,bx:number,by:number,col=ink,alpha=1,size=font)=>{const pt=screen(bx,by);glyph(g,pt.x,pt.y,col,alpha,size);};
   const reveal=transitioning?shotCamera.tableReveal:1;
   const smooth=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
   // Camera progress, not the direction or scene state, owns the rotation.
   // The saved pose is never reset; both entry and interrupted exit sample
   // the very same continuous orientation, ending on an upright front eight.
   const spinT=poolPoseProgress(elapsed),returnQ=poolTransitionPose(elapsed,destination.q);
   const projectedSphere=!!(transitioning&&original?.surface&&returnCtx);
   const returnMix=projectedSphere&&(elapsed<=.48||focus.radius>=10)?1:0;
   const holder=source?.closest<HTMLElement>('.persistent-ball'),destinationOpacity=Number(holder?.style.getPropertyValue('--ball-opacity')||1),settle=1-smooth(elapsed/.19),endpointOpacity=exiting?destinationOpacity:original?.opacity??destinationOpacity,returnOpacity=1+(endpointOpacity-1)*settle;
   overlay.dataset.targetOpacity=String(destinationOpacity);overlay.dataset.poseRenderer=projectedSphere&&returnMix>0?'spherical':'table';overlay.dataset.returnSpin=String(spinT);overlay.dataset.returnQ=returnQ.join(',');overlay.dataset.returnOpacity=String(returnOpacity);
   if(reveal>0){
    // At high zoom only draw the visible rail/pocket glyphs, never scale a bitmap of the whole table.
    for(let u=0;u<=W;u+=Math.max(2,(layout.vertical?ch:cw)/scale)){if(railOpen('y',u))continue;mark(layout.vertical?'|':'=',u,-R,ink,reveal*.7);mark(layout.vertical?'|':'=',u,H+R,ink,reveal*.7);}
    for(let v=0;v<=H;v+=Math.max(2,(layout.vertical?cw:ch)/scale)){if(railOpen('x',v))continue;mark(layout.vertical?'=':'|',-R,v,ink,reveal*.7);mark(layout.vertical?'=':'|',W+R,v,ink,reveal*.7);}
    for(const [px,py] of pockets){const rr=POCKET*scale,pt=screen(px,py);if(pt.x+rr<0||pt.x-rr>w||pt.y+rr<0||pt.y-rr>h)continue;for(let a=0;a<Math.PI*2;a+=.5)glyph('.',pt.x+Math.cos(a)*rr*1.12,pt.y+Math.sin(a)*rr*1.12,ink,reveal*.65,Math.max(5,font*.75));for(let dy=-rr;dy<=rr;dy+=ch)for(let dx=-rr;dx<=rr;dx+=cw)if(Math.hypot(dx,dy)<rr)glyph(Math.hypot(dx,dy)<rr*.65?'#':':',pt.x+dx,pt.y+dy,accent,reveal);}
    for(let u=1;u<8;u++){mark('+',u*W/8,-25,accent,reveal*.8);mark('+',u*W/8,H+25,accent,reveal*.8);}
    for(let v=1;v<4;v++){mark('+',-25,v*H/4,accent,reveal*.8);mark('+',W+25,v*H/4,accent,reveal*.8);}
   }
   const ball=(id:number,bx:number,by:number,opacity:number,shrink=1,roll=0)=>{
    const rad=R*scale*shrink,pt=screen(bx,by),px=pt.x,py=pt.y;if(px+rad<0||py+rad<0||px-rad>w||py-rad>h)return;
    if(id===8&&transitioning&&rad>=20&&original?.surface){drawTransitionSphere(ctx,original.surface,identity,px,py,rad,opacity,ink,accent,light,w,h);return;}
    const f=Math.max(4,transitioning?rad*.20:Math.min(rad*.45,18)),dx=f*.61,dy=f;
    if(rad>=10)for(let yy=-rad;yy<=rad;yy+=dy)for(let xx=-rad;xx<=rad;xx+=dx){const q=(xx*xx+yy*yy)/(rad*rad);if(q>1)continue;const z=Math.sqrt(1-q),shade=clamp(.5+z*.4-xx/rad*(.2-light*.3)-yy/rad*.25,0,1);const stripe=id>8&&Math.abs(yy*Math.cos(roll)+xx*Math.sin(roll))>rad*.48;const ramp=id===0||stripe?' .:-=':'.:-=+*#@';glyph(ramp[Math.min(ramp.length-1,Math.floor((1-shade*.62)*ramp.length))],px+xx,py+yy,id===8?ink:accent,opacity,f);}
    if(id===8){
     // A compact upright face remains readable below the sphere sampling limit.
     if(rad<10){glyph('#',px,py-rad*.80,ink,opacity,Math.max(3,rad*.64));glyph('#',px,py+rad*.80,ink,opacity,Math.max(3,rad*.64));}
     ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=paper;ctx.beginPath();ctx.arc(px,py,rad*.73,0,Math.PI*2);ctx.fill();ctx.restore();
     glyph('8',px,py,ink,opacity,Math.max(6,Math.min(22,rad*1.58)));return;
    }
    if(rad<10){
     // A compact ASCII token stays readable at phone scale without enlarging collision geometry.
     const fg=id===0||id===8?ink:accent,number=id===0?'o':String(id),size=Math.max(6,Math.min(13,rad*(id>9?1.45:1.95)));
     if(rad>3){glyph(id===8?'#':id>8?'=':id===0?' ':'-',px,py-rad*.85,fg,opacity*.9,Math.max(4,rad*.72));glyph(id===8?'#':id>8?'=':id===0?' ':'-',px,py+rad*.85,fg,opacity*.9,Math.max(4,rad*.72));}
     glyph(number,px,py,fg,opacity,size);
    }else glyph(id===0?'o':id.toString(),px,py,id===0?ink:accent,opacity,Math.max(8,transitioning?rad*.72:Math.min(rad*1.25,22)));
   };
   for(const b of matchNow.balls){const re=rackFrom.current,from=re?.balls.find(v=>v.id===b.id),f=re?ease((now-re.at)/560):1;if(!b.down||(transitioning&&b.id===8)){const opacity=b.id===8&&transitioning?(projectedSphere?1-returnMix:original?1-shotCamera.heroAlpha:1):reveal;if(opacity>0)ball(b.id,from?mix(from.x,b.x,f):b.x,from?mix(from.y,b.y,f):b.y,opacity,1,b.roll??0);}}
   if(!reduced.matches&&!exiting)for(const [id,d] of drops){const f=clamp((now-d.at)/240,0,1),[px,py]=pockets[d.pocket];if(f===1){drops.delete(id);continue;}ball(id,mix(d.x,px,f),mix(d.y,py,f),1-f,1-f*.85);}
   if(projectedSphere&&original?.surface&&returnCtx&&returnMix>0){
    if(returnLayer.width!==target.width||returnLayer.height!==target.height){returnLayer.width=target.width;returnLayer.height=target.height;}
    returnCtx.setTransform(dpr,0,0,dpr,0,0);returnCtx.clearRect(0,0,w,h);
    const exact=smooth((.035-elapsed)/.035),alpha=returnMix*returnOpacity;
    const ribbon=original.surface.ring,ringOpen=(1-smooth(elapsed/.19))*(1-exact);
    if(ribbon)drawOrbitRibbon(returnCtx,original.surface,focus.x,focus.y,focus.radius,ringOpen,false,accent);
    if(exact<1)drawTransitionSphere(returnCtx,original.surface,returnQ,focus.x,focus.y,focus.radius,alpha*(1-exact),ink,accent,light,w,h);
    if(exact>0){returnCtx.globalAlpha=alpha*exact;const d=2*focus.radius*original.extent/original.focus.radius;returnCtx.drawImage(original.canvas,focus.x-d/2,focus.y-d/2,d,d);returnCtx.globalAlpha=1;}
    if(ribbon)drawOrbitRibbon(returnCtx,original.surface,focus.x,focus.y,focus.radius,ringOpen,true,accent);
    if(settle>0&&holder?.dataset.background==='true'){returnCtx.globalCompositeOperation='destination-out';returnCtx.globalAlpha=1;for(const cut of protectedRects(false,true))returnCtx.fillRect(cut.left-r.left-3,cut.top-r.top-2,cut.width+6,cut.height+4);returnCtx.globalAlpha=1;returnCtx.globalCompositeOperation='source-over';}
    ctx.globalAlpha=1;ctx.drawImage(returnLayer,0,0,w,h);
   }else if(!projectedSphere&&transitioning&&original&&shotCamera.heroAlpha>0){if(original.surface){if(focus.radius>=10)drawSurface(ctx,original.surface,focus.x,focus.y,focus.radius,returnOpacity,w,h);}else{ctx.globalAlpha=shotCamera.heroAlpha*returnOpacity;ctx.imageSmoothingEnabled=false;const d=2*focus.radius*original.extent/original.focus.radius;ctx.drawImage(original.canvas,focus.x-d/2,focus.y-d/2,d,d);ctx.imageSmoothingEnabled=true;}}
   if(elapsed===1&&!exiting){
    const cball=matchNow.balls[0],a=aim.current;
    if(matchNow.phase==='aim'){
     const dx=Math.cos(a.angle),dy=Math.sin(a.angle),hit=firstContact(matchNow,a.angle),end=hit.d;
     if(!pendingShot.current){for(let d=R*2;d<end;d+=12)mark('.',cball.x+dx*d,cball.y+dy*d,accent,.65);mark('+',hit.x,hit.y,accent,.9);if(hit.target){const v=hit.target;for(let d=R*1.8;d<95;d+=13){const xx=v.x+v.dx*d,yy=v.y+v.dy*d;if(xx>R&&xx<W-R&&yy>R&&yy<H-R)mark(':',xx,yy,accent,.6);}}}
     const angle=Math.atan2(layout.vertical?-dx:dy,layout.vertical?dy:dx),index=(Math.round(angle/(Math.PI/4))+8)%4,stick=['-',String.fromCharCode(92),'|','/'][index];
     const stroke=pendingShot.current?clamp((now-pendingShot.current.at)/180,0,1):0,offset=R+5+a.power*35*(1-stroke)**2;
     for(let d=offset;d<offset+180;d+=10)mark(stick,cball.x-dx*d,cball.y-dy*d,ink,.9);
    }
    if(matchNow.phase==='place')ball(0,a.x,a.y,canPlace(matchNow,a.x,a.y)?.75:.28);
    if(!matchNow.breaking&&remaining(matchNow)===0&&matchNow.phase==='aim')for(let i=0;i<pockets.length;i++){
     const [px,py]=pockets[i],pt=screen(px,py),size=Math.max(8,Math.min(15,POCKET*scale*.95));ctx.save();ctx.globalAlpha=1;ctx.fillStyle=paper;ctx.beginPath();ctx.arc(pt.x,pt.y,Math.max(size*.65,POCKET*scale*.50),0,Math.PI*2);ctx.fill();ctx.restore();
     glyph(i===matchNow.called?'['+(i+1)+']':String(i+1),pt.x,pt.y,i===matchNow.called?ink:accent,1,size);
    }
    if(drag.current?.touch&&matchNow.phase==='aim'&&w>230&&h>220){const pt=screen(a.x,a.y),lens=76,half=17,lx=pt.x<w/2?w-lens-8:8,ly=clamp(pt.y-lens-16,8,h-lens-8),sx=clamp(pt.x-half,0,w-2*half),sy=clamp(pt.y-half,0,h-2*half);ctx.globalAlpha=1;ctx.drawImage(c,sx*dpr,sy*dpr,2*half*dpr,2*half*dpr,lx,ly,lens,lens);for(let i=0;i<lens;i+=6){glyph('-',lx+i,ly,ink,.9,8);glyph('-',lx+i,ly+lens,ink,.9,8);glyph('|',lx,ly+i,ink,.9,8);glyph('|',lx+lens,ly+i,ink,.9,8);}glyph('2x',lx+lens/2,ly+8,accent,1,8);}
   }
   ctx.globalAlpha=1;
   // Swap only after the transition has painted the exact first frame.
   document.documentElement.style.setProperty('--pool-source','0');
   if(exiting&&elapsed===0){cancelAnimationFrame(raf);if(source&&holder){const sr=source.getBoundingClientRect(),cuts=holder.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-sr.left-3,y:b.top-sr.top-2,width:b.width+6,height:b.height+4})):[];prepareBallReturn(source,cuts);}raf=requestAnimationFrame(()=>callback.current());}
  }
  draw(performance.now());return()=>{cancelAnimationFrame(raf);assembly.restore();document.documentElement.style.removeProperty('--gravity-pool-cut');document.documentElement.style.removeProperty('--pool-source');};
 },[source]);
 const coords=(e:{clientX:number;clientY:number})=>{const r=canvas.current!.getBoundingClientRect(),g=frameGeometry.current;return toTable(g,e.clientX-r.left,e.clientY-r.top);};
 const point=(x:number,y:number)=>{const m=match.current;const wasValid=canPlace(m,aim.current.x,aim.current.y);aim.current.x=x;aim.current.y=y;if(m.phase==='place'&&wasValid!==canPlace(m,x,y))update();if(m.phase==='aim'){const c=m.balls[0];aim.current.angle=aimAt(c.x,c.y,x,y,aim.current.angle,frameGeometry.current.scale);}};
 const fire=()=>{if(!readyRef.current||closeRef.current||cpu.current&&match.current.player===1)return;if(match.current.phase==='aim'&&(match.current.breaking||remaining(match.current)>0||match.current.called>=0))startShot(aim.current.angle,aim.current.power);};
 const adjust=(p:number)=>{aim.current.power=clamp(p,.04,1);setPower(aim.current.power);};
 const choose=(i:number)=>{if(!readyRef.current||closeRef.current||cpu.current&&match.current.player===1)return;match.current.called=i;update();};
 const reset=()=>{if(!readyRef.current||closeRef.current)return;pendingShot.current=null;setStroking(false);drag.current=null;cpuAt.current=0;rackFrom.current={at:performance.now(),balls:match.current.balls.map(b=>({...b}))};setRacking(true);match.current=rack();aim.current.angle=0;adjust(.72);save();update();};
 const canAim=ready&&!closing&&!stroking&&!racking&&m.phase==='aim'&&!(solo&&m.player===1);
 const nudge=(dir:number)=>{if(!closeRef.current&&readyRef.current&&!pendingShot.current&&!rackFrom.current&&match.current.phase==='aim'&&!(cpu.current&&match.current.player===1)){aim.current.angle+=dir*Math.PI/360;update();}};
 const stopNudge=()=>clearTimeout(holdTimer.current);
 const repeatNudge=(e:ReactPointerEvent<HTMLButtonElement>,dir:number)=>{e.currentTarget.setPointerCapture(e.pointerId);const run=()=>{nudge(dir);holdTimer.current=window.setTimeout(run,55);};holdTimer.current=window.setTimeout(run,350);};
 const needsCall=!m.breaking&&remaining(m)===0&&m.phase==='aim'&&!(solo&&m.player===1);
 const canShoot=canAim&&(!needsCall||m.called>=0);
 const validPlacement=canPlace(m,aim.current.x,aim.current.y);
 const tray=(p:0|1)=>m.groups[p]?m.balls.filter(b=>b.down&&b.id!==0&&b.id!==8&&(b.id<8)===(m.groups[p]==='solid')).map(b=>b.id.toString()).join(','):'';
 const fouls={scratch:t('cue ball pocketed','母球入袋'),'no-contact':t('no object ball contacted','未碰到目標球'),'wrong-ball':t('wrong ball first','先碰到錯誤球組'),break:t('illegal break','開球不合法'),'no-rail':t('no ball reached a cushion','未進球或碰觸球邊')};
 const message:Record<string,[string,string]>={break:['Break the rack','開球'],rolling:['Balls in motion','球正在移動'],aim:['Aim and shoot','瞄準並擊球'],continue:['Legal pot · same turn','合法進球，繼續擊球'],turn:['Pass to opponent','換對手'],foul:['Foul · ball in hand','犯規，對手自由球'],win:['Eight ball pocketed · game over','八號球入袋，比賽結束'],'early-eight':['Illegal eight · game over','八號球犯規，比賽結束']};
 return <div ref={sceneRef} className="secret-scene billiards-scene" data-transitioning="true" data-touch={touchUI} role="dialog" aria-modal="true" aria-label={t('ASCII billiards','ASCII 撞球')} data-closing={closing}>
  <canvas ref={transitionCanvas} className="pool-transition" data-active="true" aria-hidden="true"/>
  <header className="scene-bar"><span>~ $ billiards --8ball</span><button autoFocus onClick={close}>[esc] {t('return','返回')}</button></header>
  <div className="pool-score" aria-live="polite"><span>{m.player===0?'>':' '} P1 {m.groups[0]??'open'} · {remaining(m,0)}{tray(0)&&<small className="pool-tray" aria-label={t('Pocketed balls','已進袋球')}> [{tray(0)}]</small>}</span><span>{m.player===1?'>':' '} {solo?'CPU':'P2'} {m.groups[1]??'open'} · {remaining(m,1)}{tray(1)&&<small className="pool-tray" aria-label={t('Pocketed balls','已進袋球')}> [{tray(1)}]</small>}</span><span>{m.winner!==null?(solo&&m.winner===1?'CPU':'P'+(m.winner+1))+' '+t('wins','獲勝'):message[m.message]?.[zh?1:0]}{m.foul&&m.message==='foul'?' · '+fouls[m.foul]:''}</span></div>
  <canvas className="pool-table" ref={canvas} tabIndex={ready&&!closing?0:-1} aria-label={t('Pool table: arrows aim, space shoots, enter places cue','球桌：方向鍵瞄準，空白鍵擊球，Enter 放置母球')}
   onPointerMove={e=>{if(!readyRef.current||closeRef.current||pendingShot.current||rackFrom.current||solo&&m.player===1)return;const d=drag.current;if(d&&d.id!==e.pointerId)return;if(e.pointerType!=='mouse'&&!d)return;const p=coords(e);if(d&&m.phase==='aim'&&!d.touch){aim.current.angle=d.angle;adjust(Math.hypot(p.x-d.x,p.y-d.y)/210);}else if(m.phase==='aim'||m.phase==='place')point(p.x,p.y);}}
   onPointerDown={e=>{if(!readyRef.current||closeRef.current||pendingShot.current||rackFrom.current||!e.isPrimary||e.button!==0||solo&&m.player===1)return;const p=coords(e),touch=e.pointerType!=='mouse';if(m.phase==='place'){if(touch){point(p.x,p.y);drag.current={...p,angle:aim.current.angle,id:e.pointerId,touch};e.currentTarget.setPointerCapture(e.pointerId);}else if(place(m,p.x,p.y))update();return;}if(m.phase!=='aim')return;
    if(!m.breaking&&remaining(m)===0){const i=pockets.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<Math.max(45,touch?23/frameGeometry.current.scale:0));if(i>=0){choose(i);return;}}
    point(p.x,p.y);drag.current={...p,angle:aim.current.angle,id:e.pointerId,touch};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerUp={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;const p=coords(e);if(d.touch){point(p.x,p.y);update();return;}if(Math.hypot(p.x-d.x,p.y-d.y)>8)fire();}}
   onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}}
   onKeyDown={e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))e.preventDefault();if(!readyRef.current||closeRef.current||solo&&m.player===1)return;const a=aim.current;if(m.phase==='place'){const v=frameGeometry.current.vertical;if(e.key==='ArrowLeft'){if(v)a.y-=10;else a.x-=10;}if(e.key==='ArrowRight'){if(v)a.y+=10;else a.x+=10;}if(e.key==='ArrowUp'){if(v)a.x+=10;else a.y-=10;}if(e.key==='ArrowDown'){if(v)a.x-=10;else a.y+=10;}a.x=clamp(a.x,R,W-R);a.y=clamp(a.y,R,H-R);if(e.key==='Enter')place(m,a.x,a.y);update();return;}if(m.phase!=='aim')return;if(e.key==='ArrowLeft')a.angle-=.025;if(e.key==='ArrowRight')a.angle+=.025;if(e.key==='ArrowUp')adjust(a.power+.025);if(e.key==='ArrowDown')adjust(a.power-.025);if(e.key===' ')fire();}}/>
  <div className="scene-controls pool-controls"><label className="pool-opponent">{t('opponent','對手')} <select disabled={!ready} value={solo?'cpu':'local'} onChange={e=>{setSolo(e.target.value==='cpu');try{localStorage.setItem(saveKey+':mode',e.target.value);}catch{}reset();}}><option value="cpu">CPU</option><option value="local">{t('local P2','本機雙人')}</option></select></label><label className="pool-power">{t('power','力道')} <input aria-label={t('Shot power','擊球力道')} disabled={!canAim} type="range" min=".04" max="1" step=".01" value={power} onChange={e=>adjust(Number(e.target.value))}/> {Math.round(power*100)}%</label><div className="pool-fine-aim" aria-label={t('Fine aim','微調瞄準')}><button type="button" aria-label={t('Aim counterclockwise','逆時針微調')} disabled={!canAim} onPointerDown={e=>repeatNudge(e,-1)} onPointerUp={stopNudge} onPointerCancel={stopNudge} onLostPointerCapture={stopNudge} onClick={()=>nudge(-1)}>[-]</button><span>{t('aim','瞄準')} · 0.5°</span><button type="button" aria-label={t('Aim clockwise','順時針微調')} disabled={!canAim} onPointerDown={e=>repeatNudge(e,1)} onPointerUp={stopNudge} onPointerCancel={stopNudge} onLostPointerCapture={stopNudge} onClick={()=>nudge(1)}>[+]</button></div><button className="pool-shoot" disabled={m.phase==='place'?(!ready||closing||solo&&m.player===1||!validPlacement):!canShoot} onClick={()=>{if(match.current.phase==='place'){if(place(match.current,aim.current.x,aim.current.y))update();}else fire();}}>[{m.phase==='place'?t('place cue','放置母球'):needsCall&&m.called<0?t('call pocket','指定球袋'):t('shoot','擊球')}]</button><button className="pool-rack" disabled={!ready} onClick={reset}>[{t('rack again','重新排球')}]</button>
  {needsCall&&<label className="pool-pocket">{t('call pocket','指定球袋')} <select value={m.called} onChange={e=>choose(Number(e.target.value))}><option value={-1}>--</option>{pockets.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>}</div>
  <p className="scene-note pool-desktop-note">{t('Solo vs CPU or local two-player · aim, drag back and release or use shoot. Open table after break; legal pot retains turn; fouls give ball in hand; call the eight pocket.','單人對電腦或本機雙人輪流 · 瞄準、拉動後放開，或按擊球。開球後為開放球局；合法進球續打；犯規自由球；八號球須指定球袋。')}</p>
  <p className="scene-note pool-touch-note">{m.phase==='place'?(validPlacement?t('Confirm the cue ball position.','確認母球位置。'):t('Choose a clear position for the cue ball.','選擇沒有障礙物的母球位置。')):t('Tap or drag to aim. Set power, then shoot.','觸碰或拖曳瞄準，調整力道後擊球。')}</p>
 </div>;
}
