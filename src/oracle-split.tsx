import {captureSceneAssembly} from './route-assembly.js';
import {prepareBallReturn} from './ball-composite.js';
import {protectedRects} from './trace-protection.js';
import {unmaskedBall} from './ball-composite.js';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ORACLE_ANSWERS,answerPair,currentReading,oracleLines,recordReading,trackballDelta,angularStep,sampleAngular} from './ball-behavior.js';
import {nextReading} from './season-state.js';
import {discover} from './visitor-memory.js';
import {buzz} from './haptics.js';
import {scrollRotate} from './ball-scroll.js';
import {normalized,slerp,steadyProgress,moveToward,alignAtSpeed,readableSeamPose,shellSeamNormal,prefersVerticalOpening,applyAngular,forwardRotate,mul,rotation,roll as rotateBy,type Q} from './ball-geometry.js';
import {canvasBallState} from './ball-state.js';
import {readSurface,drawTransitionSphere,type AsciiSurface} from './ascii-snapshot.js';
import {drawBallWindow} from './ball-material.js';
import {makeBowls,castShell,newShellHit,shellGlyph,keepForBowl,bowlSwing,bowlFacing,type Layout} from './open-ball.js';

type Lang='en'|'zh';
type Vec=[number,number,number];
const phi=(1+Math.sqrt(5))/2;
const verts:Vec[]=[];
for(const a of [-1,1])for(const b of [-1,1])verts.push([0,a,b*phi],[a,b*phi,0],[b*phi,0,a]);
const edges:[number,number][]=[];const faces:[number,number,number][]=[];
for(let i=0;i<verts.length;i++)for(let j=i+1;j<verts.length;j++)if(Math.abs(Math.hypot(...verts[i].map((v,k)=>v-verts[j][k]))-2)<.01)edges.push([i,j]);
const adjacent=(a:number,b:number)=>edges.some(e=>e[0]===Math.min(a,b)&&e[1]===Math.max(a,b));
for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(adjacent(i,j)&&adjacent(j,k)&&adjacent(i,k))faces.push([i,j,k]);
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Faces rolled so far in this page load. They stay lit on the die when it is opened again. */
const seen=new Set<number>();
/** The two angles that bring a face to the front: the same turn for a click, a step button and a rolled result. */
function faceTarget(i:number){const f=faces[i],v=f.reduce((sum,j)=>[sum[0]+verts[j][0],sum[1]+verts[j][1],sum[2]+verts[j][2]] as Vec,[0,0,0] as Vec);return normalized(mul(rotation(1,0,0,Math.atan2(v[1],Math.hypot(v[0],v[2]))),rotation(0,1,0,Math.atan2(-v[0],v[2]))));}
type Status='idle'|'rolling'|'landed'|'inspect'|'off';
export function OracleSplit({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:(href?:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),pose=useRef<Q>(normalized(mul(rotation(1,0,0,-.25),rotation(0,1,0,.4)))),target=useRef(1),amount=useRef(0),closed=useRef(false),callback=useRef(onClose);callback.current=onClose;
 const destination=useRef<string|undefined>(undefined);
 const alignFace=useRef<Q|null>(null);
 const hitFaces=useRef<{index:number;points:Vec[];depth:number}[]>([]);
 const drag=useRef<{x:number;y:number;startX:number;startY:number;id:number;t:number}|null>(null),[slider,setSlider]=useState(1),[closing,setClosing]=useState(false);
 // The die inside is the mechanism: it shows the answer the ball last gave, and rolling it is a real reading (the same draw as the ball and the shell).
 const opened=useRef(currentReading()).current;
 const [face,setFace]=useState(opened!==null&&opened<20?opened:-1),[reading,setReading]=useState<number|null>(opened),[restored,setRestored]=useState(opened!==null),[seenN,setSeenN]=useState(seen.size);
 const [status,setStatus]=useState<Status>(opened===null?'idle':opened<20?'landed':'off');
 const dieBounds=useRef({x:0,y:0,r:1}),idleSpin=useRef(true),scrollPending=useRef(0);
 const tile=useRef<{x:number;y:number;half:number;points:Vec[];rise:number}>({x:0,y:0,half:20,points:[],rise:0}),tileHot=useRef(0),tileOverRef=useRef(false),tileOutRef=useRef(false),[tileOut,setTileOut]=useState(false);
 const spin=useRef<Vec>([0,0,0]),vel=useRef<Vec>([0,0,0]),lastMove=useRef(0),pending=useRef<number|null>(null),offTarget=useRef(opened!==null&&opened>=20?1:0),offAmount=useRef(0),landedAt=useRef(-1e9);
 const readingRef=useRef(reading),statusRef=useRef(status);readingRef.current=reading;statusRef.current=status;
 const zh=lang==='zh',t=(en:string,cn:string)=>zh?cn:en,faceRef=useRef(face);faceRef.current=face;const zhRef=useRef(zh);zhRef.current=zh;
 const close=()=>{if(closed.current)return;drag.current=null;closed.current=true;target.current=0;setClosing(true);};
 useLayoutEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};window.addEventListener('keydown',h,true);window.addEventListener('portfolio-scene-close',close);return()=>{window.removeEventListener('keydown',h,true);window.removeEventListener('portfolio-scene-close',close);};},[]);
 useLayoutEffect(()=>{
  const c=canvas.current,scene=c?.closest<HTMLElement>('.secret-scene');if(!c||!source||!scene)return;const ctx=c.getContext('2d'),shell=source.getContext('2d');if(!ctx||!shell)return;
  const assembly=captureSceneAssembly(scene);assembly.update(1,0);
  const sr=source.getBoundingClientRect(),parent=source.parentElement!.getBoundingClientRect();
  const sourceX=Number(source.dataset.ballCenterX)||sr.width/2,sourceY=Number(source.dataset.ballCenterY)||sr.height/2;
  const worldX=sr.left+sourceX,worldY=sr.top+sourceY,originalR=Number(source.dataset.ballDiameter)/2||Math.min(sr.width,sr.height)*.48;
  const original=document.createElement('canvas');original.width=source.width;original.height=source.height;original.getContext('2d')!.drawImage(unmaskedBall(source),0,0);
  const savedStyle=source.getAttribute('style'),originalWidth=source.width,originalHeight=source.height;
  const facing=source.dataset.q??'',root=document.documentElement,saved=normalized(canvasBallState(source).q);
  const size=Math.max(6,Math.min(9.6,sr.width/91));
  const surface:AsciiSurface=readSurface(source)??{radius:originalR,size,cellWidth:size*.61,font:'"Geist Mono",monospace',cells:[]};
  root.dataset.splitLive='true';source.dataset.splitFacing=facing;
  const screenW=innerWidth,screenH=innerHeight,vertical=prefersVerticalOpening(screenW,screenH);
  source.dataset.splitAxis=vertical?'y':'x';source.dataset.splitCenter=worldX.toFixed(2)+','+worldY.toFixed(2);
  Object.assign(source.style,{position:'absolute',left:-parent.left+'px',top:-parent.top+'px',width:screenW+'px',height:screenH+'px',maxWidth:'none',maskImage:'none',webkitMaskImage:'none'});
  const sdpr=Math.min(2,devicePixelRatio||1);source.width=Math.round(screenW*sdpr);source.height=Math.round(screenH*sdpr);
  // Keep the original canvas, radius and exact sealed capture. Align the
  // actual material seam before separation; reverse the same path on exit.
  const aligned=readableSeamPose(saved,vertical);
  // The pair keeps the 42's gap (1.12 radii from the centre to each bowl). When the free band has no room for that, the ball gives up size as it
  // opens rather than letting the two bowls overlap, and gets it back as it closes.
  let fitR=originalR,maxSpread=0,cenX=worldX,cenY=worldY;
  const separation=(p:number)=>steadyProgress((p-.36)/.64);
  const hit=newShellHit();
  function drawShell(p:number,accent:string,ink:string,lightShift:number){
   shell!.setTransform(sdpr,0,0,sdpr,0,0);shell!.clearRect(0,0,screenW,screenH);
   const sep=separation(p),R=lerp(originalR,fitR,sep),spread=maxSpread*sep,q=slerp(saved,aligned,steadyProgress(p/.36)),normal=shellSeamNormal(q);
   const layout:Layout={radius:R,vertical,spread,swing:bowlSwing(separation(p)),reachX:Math.abs(normal[0])*spread,reachY:Math.abs(normal[1])*spread};
   const bowls=makeBowls(layout,q),cw=surface.cellWidth,ch=surface.size*1.14;
   if(p===0){shell!.drawImage(original,sr.left,sr.top,sr.width,sr.height);}
   else if(spread===0){drawTransitionSphere(shell!,surface,q,cenX,cenY,R,1,ink,accent,lightShift,screenW,screenH);}
   else{
    shell!.save();shell!.font='600 '+surface.size+'px '+surface.font;shell!.textAlign='center';shell!.textBaseline='middle';
    const nx=Math.ceil((R+layout.reachX)/cw),ny=Math.ceil((R+layout.reachY)/ch);
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){
     const x=cenX+i*cw,y=cenY+j*ch;if(x<0||x>screenW||y<0||y>screenH||!castShell(bowls,i*cw/R,j*ch/R,hit))continue;
     const m=shellGlyph(hit,lightShift,Math.min(1,spread/Math.max(1,R*.15)),!!surface.hasFortune,!!surface.instrument,vertical);if(m.glyph===' ')continue;
     shell!.fillStyle=m.accent?accent:ink;shell!.globalAlpha=m.alpha;shell!.fillText(m.glyph,x,y,cw*1.02);
    }
    shell!.restore();
    if(surface.window)for(const H of bowls)drawBallWindow(shell!,surface.window,H.wq,cenX+H.ux*R,cenY+H.uy*R,R,accent,1,1,1,keepForBowl(layout,H,q),vertical);
   }
   source!.dataset.bowlFacing=bowlFacing(bowls);source!.dataset.splitAmount=String(p);source!.dataset.splitSpread=String(spread);source!.dataset.splitPose=q.map(n=>n.toFixed(6)).join(',');source!.dataset.splitSeamNormal=normal.map(n=>n.toFixed(6)).join(',');
  }
  const initialStyle=getComputedStyle(root);drawShell(0,initialStyle.getPropertyValue('--accent').trim(),initialStyle.getPropertyValue('--ink').trim(),root.dataset.theme==='dark'?1:0);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,paintKey='',light=0,chrome=0;
  function draw(now:number){
   if(!c||!ctx)return;frame=requestAnimationFrame(draw);if(document.hidden){last=0;return;}const dt=Math.min(.05,last?(now-last)/1000:.016);last=now;
   amount.current=reduced.matches?target.current:moveToward(amount.current,target.current,dt/1.9);
   if(Math.abs(amount.current-target.current)<.001)amount.current=target.current;
   if(alignFace.current){const a=alignFace.current,d=Math.abs(a.reduce((n,v,i)=>n+v*pose.current[i],0));if(reduced.matches||d>1-1e-6){pose.current=a;alignFace.current=null;}else pose.current=alignAtSpeed(pose.current,a,dt);}
   if(scrollPending.current){const step=reduced.matches||Math.abs(scrollPending.current)<.2?scrollPending.current:scrollPending.current*(1-Math.exp(-dt*22));scrollPending.current-=step;pose.current=scrollRotate(pose.current,step);}
   if(idleSpin.current&&!alignFace.current&&!drag.current&&!closed.current&&!reduced.matches&&pending.current===null&&offTarget.current===0)pose.current=scrollRotate(pose.current,dt*42);
   
   // Rolling and coasting: one angular velocity that decays. A roll lands on its drawn face once it is slow enough; a throw only turns.
   {const speed=Math.hypot(...spin.current);
    if(speed>0){if(pending.current!==null){const decay=Math.exp(-dt*1.7),travel=(1-decay)/1.7;pose.current=applyAngular(pose.current,spin.current.map(v=>v*travel) as Vec);spin.current=spin.current.map(v=>v*decay) as Vec;if(Math.hypot(...spin.current)<1.15||reduced.matches)land(pending.current);}
     else if(reduced.matches)spin.current=[0,0,0];else{const step=angularStep(spin.current,dt);pose.current=applyAngular(pose.current,step.delta);spin.current=step.velocity;}}
    offAmount.current=reduced.matches?offTarget.current:offAmount.current+(offTarget.current-offAmount.current)*(1-Math.exp(-dt*3.2));if(Math.abs(offAmount.current-offTarget.current)<.002)offAmount.current=offTarget.current;
    c.dataset.face=String(faceRef.current);c.dataset.status=statusRef.current;c.dataset.reading=readingRef.current===null?'':String(readingRef.current);c.dataset.spin=Math.hypot(...spin.current).toFixed(3);}
   chrome=reduced.matches?(closed.current?0:1):chrome+((closed.current?0:1)-chrome)*(1-Math.exp(-dt*5));if(chrome<.001)chrome=0;if(chrome>.999)chrome=1;
   assembly.update(1-smooth(chrome/.65),smooth((chrome-.2)/.8));
   const holder=source!.closest<HTMLElement>('.persistent-ball'),targetOpacity=Number(holder?.style.getPropertyValue('--ball-opacity')||1);root.style.setProperty('--split-source',String(closed.current?1+(targetOpacity-1)*(1-smooth(chrome/.22)):1));
   const p=amount.current,r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=r.width,h=r.height;
   // The ball glides to the middle of the free band (between the title bar and the controls) while the seam turns to the cut,
   // so the pair never opens under a bar; closing runs the same glide backward and the ball lands exactly where it was.
   {const glide=steadyProgress(p/.36),bandTop=r.top+6,bandBottom=r.bottom-6;
    cenX=lerp(worldX,r.left+w/2,glide);cenY=lerp(worldY,(bandTop+bandBottom)/2,glide);
    const half=vertical?(bandBottom-bandTop)/2-2:Math.min(screenW/2,r.left+w/2)-8;fitR=Math.max(20,Math.min(originalR,half/2.12));maxSpread=1.12*fitR;}
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   const style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink').trim(),paper=style.getPropertyValue('--paper').trim(),accent=style.getPropertyValue('--accent').trim(),line=style.getPropertyValue('--line').trim();
   const targetLight=document.documentElement.dataset.theme==='dark'?1:0;light=reduced.matches?targetLight:light+(targetLight-light)*(1-Math.exp(-dt*10));if(Math.abs(light-targetLight)<.003)light=targetLight;
   tileHot.current+=((tileOverRef.current&&!closed.current?1:0)-tileHot.current)*(1-Math.exp(-dt*10));if(tileHot.current<.003)tileHot.current=0;
   const pulse=Math.max(0,1-(now-landedAt.current)/450),key=[tile.current.rise>.02||p>.8?reduced.matches?0:Math.round(now/33):0,tileHot.current.toFixed(2),w,h,dpr,ink,paper,accent,p,closed.current,pose.current.join(','),faceRef.current,light,chrome,offAmount.current,pulse.toFixed(2),seen.size,readingRef.current].join('|');if(key===paintKey)return;paintKey=key;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.globalAlpha=1;drawShell(p,accent,ink,light);
   const cx=cenX-r.left,cy=cenY-r.top,R=lerp(originalR,fitR,separation(p)),spread=maxSpread*separation(p),font=Math.max(7,Math.min(14,R/12)),cw=font*.61,ch=font;
   function glyph(g:string,x:number,y:number,col=ink,a=1,size=font){ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=a;ctx!.fillText(g,x,y);}
   const open=steadyProgress((p-.36)/.64),vis=open*(1-.8*smooth(offAmount.current)),scale=Math.min(R*.42,spread*.68)*open,rot=(v:Vec)=>{
    const [x,y,z]=forwardRotate(pose.current,...v);
    return [cx+x*scale,cy+y*scale,z] as Vec;
   };
   dieBounds.current={x:r.left+cx,y:r.top+cy,r:Math.max(1,scale*Math.hypot(...verts[0]))};c.dataset.diePose=pose.current.map(v=>v.toFixed(6)).join(',');c.dataset.idleSpin=String(idleSpin.current&&!reduced.matches&&!alignFace.current&&!closed.current&&offTarget.current===0);
   const projected=verts.map(rot);c.dataset.verts=projected.map(v=>v[0].toFixed(1)+','+v[1].toFixed(1)+','+v[2].toFixed(2)).join(';');
   hitFaces.current=faces.map((f,index)=>{const points=f.map(i=>projected[i]);return {index,points,depth:points.reduce((n,v)=>n+v[2],0)/3};}).sort((a,b)=>a.depth-b.depth);
   // Selected face is rendered as a real surface, occluded by nearer faces.
   for(const f of hitFaces.current){if(f.depth<=0)continue;const [a,b,c]=f.points;const minX=Math.min(a[0],b[0],c[0]),maxX=Math.max(a[0],b[0],c[0]),minY=Math.min(a[1],b[1],c[1]),maxY=Math.max(a[1],b[1],c[1]);const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.1)continue;for(let y=minY;y<=maxY;y+=ch)for(let x=minX;x<=maxX;x+=cw){const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;if(u>=0&&v>=0&&u+v<=1){const sel=f.index===faceRef.current,was=seen.has(f.index);glyph(sel?'+':was?':':'.',x,y,sel||was?accent:line,vis*(sel?.75+.25*pulse:was?.5:.75));}}}
   const selected=faces[faceRef.current]??[];
   for(const [a,b] of edges){const v=projected[a],u=projected[b],dist=Math.hypot(u[0]-v[0],u[1]-v[1]);const front=(u[2]+v[2])/2>0,marked=selected.includes(a)&&selected.includes(b);
    for(let i=0;i<=dist;i+=Math.max(4,cw)){const f=dist?i/dist:0;glyph(marked?'#':front?'+':'.',v[0]+(u[0]-v[0])*f,v[1]+(u[1]-v[1])*f,marked?accent:ink,vis*(front||marked?1:.24));}}
   for(let i=0;i<projected.length;i++){const v=projected[i];glyph('*',v[0],v[1],selected.includes(i)?accent:ink,vis*(v[2]>0?1:.36));}
   // Every face that looks at you has its answer written on it, laid into the face's own plane (so it tilts with the die) and
   // fading as the face turns away. The face you selected is lit in the accent colour.
   const zhNow=zhRef.current;
   if(scale>4){
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    for(const f of hitFaces.current){
     if(f.depth<=0)continue;const [a,b,c3]=f.points,area=(b[0]-a[0])*(c3[1]-a[1])-(b[1]-a[1])*(c3[0]-a[0]),facingZ=Math.abs(area)/(Math.hypot(b[0]-a[0],b[1]-a[1],(b[2]-a[2])*scale)*Math.hypot(c3[0]-a[0],c3[1]-a[1],(c3[2]-a[2])*scale)||1);
     const show=smooth((facingZ-.3)/.4);if(show<.03)continue;
     const idx=faces[f.index],V=idx.map(i=>verts[i]),g:Vec=[(V[0][0]+V[1][0]+V[2][0])/3,(V[0][1]+V[1][1]+V[2][1])/3,(V[0][2]+V[1][2]+V[2][2])/3];
     // Choose the inscription's orientation once in the face's canonical reading pose, never from the current screen angle.
     const canonical=faceTarget(f.index);let top=0;for(let k=1;k<3;k++)if(forwardRotate(canonical,...V[k])[1]<forwardRotate(canonical,...V[top])[1])top=k;
     const d:Vec=[V[top][0]-g[0],V[top][1]-g[1],V[top][2]-g[2]],dl=Math.hypot(...d),e2:Vec=[d[0]/dl,d[1]/dl,d[2]/dl];
     const n:Vec=[(V[1][1]-V[0][1])*(V[2][2]-V[0][2])-(V[1][2]-V[0][2])*(V[2][1]-V[0][1]),(V[1][2]-V[0][2])*(V[2][0]-V[0][0])-(V[1][0]-V[0][0])*(V[2][2]-V[0][2]),(V[1][0]-V[0][0])*(V[2][1]-V[0][1])-(V[1][1]-V[0][1])*(V[2][0]-V[0][0])],nl=Math.hypot(...n);
     let e1:Vec=[(e2[1]*n[2]-e2[2]*n[1])/nl,(e2[2]*n[0]-e2[0]*n[2])/nl,(e2[0]*n[1]-e2[1]*n[0])/nl];
     const at=(u:number,v:number)=>rot([g[0]+e1[0]*u+e2[0]*v,g[1]+e1[1]*u+e2[1]*v,g[2]+e1[2]*u+e2[2]*v]);
     const o=rot(g);let px=at(1,0),py=at(0,1);
     // keep the writing the right way round whatever the sign of the face normal
     if((px[0]-o[0])*-(py[1]-o[1])-(px[1]-o[1])*-(py[0]-o[0])<0){e1=[-e1[0],-e1[1],-e1[2]];px=at(1,0);}
     const lines=oracleLines(ORACLE_ANSWERS[f.index][zhNow?1:0],zhNow),most=Math.max(...lines.map(l=>zhNow?l.length*1.9:l.length)),inr=.577;
     const size=Math.min(inr*.95/(lines.length*1.15),inr*1.7/(most*.62)),sel=f.index===faceRef.current&&faceRef.current>=0;
     ctx.setTransform(dpr*(px[0]-o[0]),dpr*(px[1]-o[1]),-dpr*(py[0]-o[0]),-dpr*(py[1]-o[1]),dpr*o[0],dpr*o[1]);
     const fs=size,lh=fs*1.15,total=lines.length*lh;
     ctx.font='700 '+fs+'px "Geist Mono",monospace';ctx.globalAlpha=vis*show*(sel?.95+.05*pulse:.8);
     lines.forEach((line,k)=>{const ly=inr*.2-total/2+(k+.5)*lh;ctx.lineWidth=fs*.22;ctx.strokeStyle=paper;ctx.strokeText(line,0,ly);ctx.fillStyle=sel?accent:ink;ctx.fillText(line,0,ly);});
    }
    ctx.restore();ctx.setTransform(dpr,0,0,dpr,0,0);
   }
   // A rogue triangular face, the same geometry as a face of the D20. Its edges shimmer, but the inscription never becomes a different answer.
   {const rise=smooth((open-.8)/.2),half=Math.max(17,R*.17),top=6,clock=reduced.matches?0:now,hot=tileHot.current;
    const tx=vertical?lerp(cx,Math.min(w-half-8,cx+R*1.02),rise):cx,ty=vertical?cy:lerp(cy,Math.max(top+half+6,cy-R*1.0),rise),bob=Math.sin(clock/700)*2*rise;
    const tilt=Math.sin(clock/1600)*.18*(1-hot),yaw=Math.sin(clock/2100)*.34*(1-hot),cs=Math.cos(tilt),sn=Math.sin(tilt);
    const points:Vec[]=[[-Math.sqrt(3)*half/2,half/2,0],[Math.sqrt(3)*half/2,half/2,0],[0,-half,0]].map(([x,y])=>[tx+x*Math.cos(yaw)*cs-y*sn,ty+bob+x*Math.cos(yaw)*sn+y*cs,0] as Vec);
    tile.current={x:tx,y:ty+bob,half,points,rise};c.dataset.tile=rise>.9?[tx,ty+bob,half].map(n=>n.toFixed(1)).join(','):'';c.dataset.tileShape='triangle';c.dataset.tilePoints=points.map(v=>v.slice(0,2).join(',')).join(';');
    if(rise>.02){ctx.save();ctx.globalAlpha=rise;ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=paper;ctx.fill();ctx.clip();
     const step=Math.max(3,cw*.75);for(let y=ty+bob-half;y<=ty+bob+half;y+=step*1.35)for(let x=tx-half;x<=tx+half;x+=step){const wave=Math.sin((x-tx)*.22+(y-ty)*.17-clock/620);glyph(wave>.45?':':'.',x,y,accent,rise*(.12+.12*(wave+1)+hot*.12),Math.max(6,font*.76));}
     ctx.restore();
     for(let i=0;i<3;i++){const a=points[i],b=points[(i+1)%3],dist=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(3,Math.ceil(dist/step));for(let k=0;k<=count;k++){const f=k/count,wave=Math.sin(f*8+i*2-clock/460);glyph(hot>.5?'#':wave>.4?'*':wave<-.4?':':'+',lerp(a[0],b[0],f),lerp(a[1],b[1],f),accent,rise*(.65+.2*(wave+1)/2+.15*hot),Math.max(7,font));}}
     ctx.save();ctx.translate(tx,ty+bob);ctx.rotate(tilt);ctx.scale(Math.cos(yaw),1);ctx.font='700 '+half*.66+'px "Geist Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=rise*(.75+.18*(.5+.5*Math.sin(clock/900))+.07*hot);ctx.strokeStyle=paper;ctx.lineWidth=half*.10;ctx.strokeText('42',0,half*.05);ctx.fillStyle=accent;ctx.fillText('42',0,half*.05);ctx.restore();ctx.globalAlpha=1;}
    if(rise>.9!==tileOutRef.current){tileOutRef.current=rise>.9;setTileOut(rise>.9);}}
   // An answer that is not one of the twenty faces (42, a greeting) is never on the die: it appears in the gap the die leaves behind.
   if(offAmount.current>.01&&readingRef.current!==null&&readingRef.current>=20){const text=answerPair(readingRef.current)[zhNow?1:0],lines=oracleLines(text,zhNow),longest=Math.max(...lines.map(l=>l.length)),size=Math.max(9,Math.min(R*.3,spread*1.7/(longest*(zhNow?1:.62))));
    lines.forEach((line,k)=>glyph(line,cx,cy+(k-(lines.length-1)/2)*size*1.25,accent,smooth(offAmount.current),size));}
   ctx.globalAlpha=1;c.dataset.splitAmount=String(p);c.dataset.renderer='live-source-canvas';c.dataset.sourceFacing=facing;c.dataset.sourceCenter=worldX.toFixed(2)+','+worldY.toFixed(2);c.dataset.center=cenX.toFixed(1)+','+cenY.toFixed(1)+','+R.toFixed(1)+','+spread.toFixed(1)+','+(vertical?'y':'x');
   if(closed.current&&amount.current===0&&chrome===0){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>callback.current(destination.current));}
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);assembly.restore();root.style.removeProperty('--split-source');if(savedStyle===null)source.removeAttribute('style');else source.setAttribute('style',savedStyle);source.width=originalWidth;source.height=originalHeight;source.getContext('2d')?.drawImage(original,0,0);const holder=source.closest<HTMLElement>('.persistent-ball'),rect=source.getBoundingClientRect(),cuts=holder?.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-rect.left-3,y:b.top-rect.top-2,width:b.width+6,height:b.height+4})):[];prepareBallReturn(source,cuts);delete source.dataset.splitAmount;delete source.dataset.splitSpread;delete source.dataset.splitFacing;delete source.dataset.splitCenter;delete source.dataset.splitAxis;delete source.dataset.splitPose;delete source.dataset.splitSeamNormal;delete source.dataset.bowlFacing;delete root.dataset.splitLive;};
 },[source]);
 // Scrolling turns the die the way it turns the ball: one revolution per SCROLL_REVOLUTION px about the same tilted axis
 // (scrollRotate). Scrolling down moves the near surface right and up. The page itself cannot scroll while the scene is open.
 useEffect(()=>{const scene=canvas.current?.closest<HTMLElement>('.secret-scene');if(!scene)return;
  const wheel=(e:WheelEvent)=>{if(closed.current||e.ctrlKey)return;e.preventDefault();if(pending.current!==null)land(pending.current);idleSpin.current=false;alignFace.current=null;spin.current=[0,0,0];
   scrollPending.current+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);};
  scene.addEventListener('wheel',wheel,{passive:false});return()=>scene.removeEventListener('wheel',wheel);},[]);
 // Opening the ball turns the die to the answer it last gave.
 useEffect(()=>{if(opened!==null&&opened<20){seen.add(opened);setSeenN(seen.size);alignFace.current=faceTarget(opened);}},[]);
 /** Is the pointer on the rogue face (only once it is out of the die)? */
 const overTile=(e:{clientX:number;clientY:number;currentTarget:HTMLCanvasElement})=>{const t0=tile.current;if(t0.rise<.9||closed.current)return false;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,[a,b,c]=t0.points;if(!a||!b||!c)return false;const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;return u>=-.12&&v>=-.12&&u+v<=1.12;};
 const launch=()=>{if(closed.current)return;destination.current='scene:forty-two';close();};
 const select=(n:number)=>{if(closed.current||pending.current!==null)return;idleSpin.current=false;scrollPending.current=0;spin.current=[0,0,0];const i=(n+20)%20;setFace(i);faceRef.current=i;offTarget.current=0;setStatus(readingRef.current===i?'landed':'inspect');alignFace.current=faceTarget(i);};
 const land=(i:number)=>{
  pending.current=null;idleSpin.current=false;spin.current=[0,0,0];setReading(i);setRestored(false);recordReading(i);
  if(i<20){spin.current=[0,0,0];seen.add(i);setSeenN(seen.size);faceRef.current=i;setFace(i);alignFace.current=faceTarget(i);landedAt.current=performance.now();offTarget.current=0;setStatus('landed');buzz(2);}
  else{faceRef.current=-1;setFace(-1);offTarget.current=1;setStatus('off');if(answerPair(i)[0]==='42')discover('answer');buzz(1);}
 };
 const roll=()=>{
  if(closed.current||pending.current!==null)return;
  const i=nextReading();idleSpin.current=false;scrollPending.current=0;alignFace.current=null;drag.current=null;offTarget.current=0;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){pending.current=i;land(i);return;}
  const dir=()=>Math.random()<.5?-1:1;pending.current=i;spin.current=[dir()*(8+Math.random()*5),dir()*(9+Math.random()*6),dir()*(2+Math.random()*3)];setStatus('rolling');
 };
 const label=(restored?t('last reading','上一次的答案'):t('reading','答案'))+' · ',nn=String(face+1).padStart(2,'0')+'/20 · ';
 const statusText=status==='rolling'?t('rolling…','擲骰中…'):status==='off'&&reading!==null?label+answerPair(reading)[zh?1:0]+' · '+t('not on the die','不在骰子上'):status==='landed'&&face>=0?label+nn+ORACLE_ANSWERS[face][zh?1:0]:status==='inspect'&&face>=0?t('face ','面 ')+nn+ORACLE_ANSWERS[face][zh?1:0]:t('no reading yet · roll the die','還沒有答案 · 擲骰子');
 return <div className="secret-scene" role="dialog" aria-modal="true" aria-label={t('Oracle exploded view','八號球拆解')} data-closing={closing}>
  <header className="scene-bar"><span>~ $ disassemble 8ball</span><button autoFocus onClick={close}>[esc] {t('return','返回')}</button></header>
  <canvas className="split-canvas" ref={canvas} tabIndex={closing?-1:0} aria-label={t('The die inside the oracle. Drag or arrow keys turn it; Space or Enter rolls it.','八號球裡的骰子。拖曳或方向鍵旋轉；空白鍵或 Enter 擲骰。')}
    onPointerDown={e=>{if(closed.current||!e.isPrimary||e.button!==0)return;if(pending.current!==null){land(pending.current);return;}idleSpin.current=false;scrollPending.current=0;alignFace.current=null;spin.current=[0,0,0];vel.current=[0,0,0];lastMove.current=0;drag.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId,t:e.timeStamp};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerLeave={e=>{tileOverRef.current=false;e.currentTarget.style.cursor='';}}
    onPointerMove={e=>{if(!drag.current){if(e.pointerType!=='touch'){const o=overTile(e);tileOverRef.current=o;e.currentTarget.style.cursor=o?'pointer':'';}return;}if(drag.current.id!==e.pointerId)return;const b=dieBounds.current,dt=Math.max(.008,(e.timeStamp-drag.current.t)/1000),delta=trackballDelta((drag.current.x-b.x)/b.r,(drag.current.y-b.y)/b.r,(e.clientX-b.x)/b.r,(e.clientY-b.y)/b.r);pose.current=applyAngular(pose.current,delta);vel.current=sampleAngular(vel.current,delta,dt);lastMove.current=e.timeStamp;drag.current={...drag.current,x:e.clientX,y:e.clientY,t:e.timeStamp};}}
    onPointerUp={e=>{const d=drag.current;drag.current=null;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>7){if(e.timeStamp-lastMove.current<90&&!matchMedia('(prefers-reduced-motion: reduce)').matches){spin.current=[...vel.current];}return;}if(overTile(e)){launch();return;}const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(const f of [...hitFaces.current].reverse()){if(f.depth<=0)continue;const [a,b,c]=f.points,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.1)continue;const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;if(u>=0&&v>=0&&u+v<=1){select(f.index);break;}}}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
    onKeyDown={e=>{if(closed.current)return;if(e.key===' '||e.key==='Enter'){e.preventDefault();roll();return;}if(e.key.startsWith('Arrow')){e.preventDefault();if(pending.current!==null)land(pending.current);idleSpin.current=false;scrollPending.current=0;alignFace.current=null;spin.current=[0,0,0];pose.current=rotateBy(pose.current,e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0,e.key==='ArrowUp'?-.16:e.key==='ArrowDown'?.16:0);}}}/>
  <div className="scene-controls"><label>{t('separation','分離程度')} <input disabled={closing} type="range" min=".05" max="1" step=".01" value={slider} onChange={e=>{if(closed.current)return;const v=Number(e.target.value);setSlider(v);target.current=v;}}/></label><button disabled={closing||status==='rolling'} onClick={roll}>[{t('roll','擲骰')}]</button><button disabled={closing} onClick={()=>select(face<0?19:face-1)}>[&lt;]</button><span className="split-status" aria-live="polite">{statusText}{status==='off'&&reading!==null&&answerPair(reading)[0]==='42'?<> · <a href="#/writing/.answer" onClick={e=>{e.preventDefault();destination.current=e.currentTarget.hash;close();}}>0x2A ↗</a></>:null}</span><button disabled={closing} onClick={()=>select(face+1)}>[&gt;]</button></div>
  <p className="scene-note">{t('Twenty faces, twenty answers. A twenty-first is never on the die.','二十個面，二十個答案。第二十一個從不在骰子上。')} <span style={{opacity:.65}}>{seenN}/20 {t('rolled','已擲出')}</span> {tileOut?<button className="scene-link" disabled={closing} onClick={launch}>{t('[42 ↗] the loose piece','[42 ↗] 異常面')}</button>:null}</p>
 </div>;
}
