import {captureSceneAssembly} from './route-assembly.js';
import {prepareBallReturn} from './ball-composite.js';
import {protectedRects} from './trace-protection.js';
import {unmaskedBall} from './ball-composite.js';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ORACLE_ANSWERS} from './ball-behavior.js';
import {normalized,slerp,seamPresentationPose,shellSeamNormal,prefersVerticalOpening} from './ball-geometry.js';
import {canvasBallState} from './ball-state.js';
import {readSurface,drawTransitionSphere,type AsciiSurface} from './ascii-snapshot.js';
import {drawBallWindow} from './ball-material.js';
import {makeBowls,castShell,newShellHit,shellGlyph,keepForBowl,type Layout} from './open-ball.js';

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
export function OracleSplit({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:(href?:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),angle=useRef({x:-.25,y:.4}),target=useRef(1),amount=useRef(0),closed=useRef(false),callback=useRef(onClose);callback.current=onClose;
 const destination=useRef<string|undefined>(undefined);
 const alignFace=useRef<{x:number;y:number}|null>(null);
 const hitFaces=useRef<{index:number;points:Vec[];depth:number}[]>([]);
 const drag=useRef<{x:number;y:number;startX:number;startY:number;id:number}|null>(null),[slider,setSlider]=useState(1),[face,setFace]=useState(0),[closing,setClosing]=useState(false);
 const zh=lang==='zh',t=(en:string,cn:string)=>zh?cn:en,faceRef=useRef(face);faceRef.current=face;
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
  const aligned=seamPresentationPose(saved,vertical);
  const margin=vertical?Math.min(worldY-originalR-8,screenH-worldY-originalR-8):Math.min(worldX-originalR-8,screenW-worldX-originalR-8);
  const maxSpread=Math.max(0,Math.min(originalR*1.12,margin));
  const separation=(p:number)=>smooth((p-.14)/.86);
  const hit=newShellHit();
  function drawShell(p:number,accent:string,ink:string,lightShift:number){
   shell!.setTransform(sdpr,0,0,sdpr,0,0);shell!.clearRect(0,0,screenW,screenH);
   const spread=maxSpread*separation(p),q=slerp(saved,aligned,smooth(p/.14)),normal=shellSeamNormal(q);
   const layout:Layout={radius:originalR,vertical,spread,swing:0,reachX:Math.abs(normal[0])*spread,reachY:Math.abs(normal[1])*spread};
   const bowls=makeBowls(layout,q),R=originalR,cw=surface.cellWidth,ch=surface.size*1.14;
   if(p===0){shell!.drawImage(original,sr.left,sr.top,sr.width,sr.height);}
   else if(spread===0){drawTransitionSphere(shell!,surface,q,worldX,worldY,R,1,ink,accent,lightShift,screenW,screenH);}
   else{
    shell!.save();shell!.font='600 '+surface.size+'px '+surface.font;shell!.textAlign='center';shell!.textBaseline='middle';
    const nx=Math.ceil((R+layout.reachX)/cw),ny=Math.ceil((R+layout.reachY)/ch);
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){
     const x=worldX+i*cw,y=worldY+j*ch;if(x<0||x>screenW||y<0||y>screenH||!castShell(bowls,i*cw/R,j*ch/R,hit))continue;
     const m=shellGlyph(hit,lightShift,Math.min(1,spread/Math.max(1,R*.15)),!!surface.hasFortune,!!surface.instrument);if(m.glyph===' ')continue;
     shell!.fillStyle=m.accent?accent:ink;shell!.globalAlpha=m.alpha;shell!.fillText(m.glyph,x,y,cw*1.02);
    }
    shell!.restore();
    if(surface.window)for(const H of bowls)drawBallWindow(shell!,surface.window,H.wq,worldX+H.ux*R,worldY+H.uy*R,R,accent,1,1,1,keepForBowl(layout,H,q));
   }
   source!.dataset.splitAmount=String(p);source!.dataset.splitSpread=String(spread);source!.dataset.splitPose=q.map(n=>n.toFixed(6)).join(',');source!.dataset.splitSeamNormal=normal.map(n=>n.toFixed(6)).join(',');
  }
  const initialStyle=getComputedStyle(root);drawShell(0,initialStyle.getPropertyValue('--accent').trim(),initialStyle.getPropertyValue('--ink').trim(),root.dataset.theme==='dark'?1:0);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,paintKey='',light=0,chrome=0;
  function draw(now:number){
   if(!c||!ctx)return;frame=requestAnimationFrame(draw);if(document.hidden){last=0;return;}const dt=Math.min(.05,last?(now-last)/1000:.016);last=now;
   amount.current=reduced.matches?target.current:amount.current+(target.current-amount.current)*(1-Math.exp(-dt*4.6));
   if(Math.abs(amount.current-target.current)<.001)amount.current=target.current;
   if(alignFace.current){const a=alignFace.current,deltaX=Math.atan2(Math.sin(a.x-angle.current.x),Math.cos(a.x-angle.current.x)),deltaY=Math.atan2(Math.sin(a.y-angle.current.y),Math.cos(a.y-angle.current.y));if(reduced.matches||Math.abs(deltaX)+Math.abs(deltaY)<.003){angle.current=a;alignFace.current=null;}else{const f=1-Math.exp(-dt*8);angle.current.x+=deltaX*f;angle.current.y+=deltaY*f;}}
   
   chrome=reduced.matches?(closed.current?0:1):chrome+((closed.current?0:1)-chrome)*(1-Math.exp(-dt*5));if(chrome<.001)chrome=0;if(chrome>.999)chrome=1;
   assembly.update(1-smooth(chrome/.65),smooth((chrome-.2)/.8));
   const holder=source!.closest<HTMLElement>('.persistent-ball'),targetOpacity=Number(holder?.style.getPropertyValue('--ball-opacity')||1);root.style.setProperty('--split-source',String(closed.current?1+(targetOpacity-1)*(1-smooth(chrome/.22)):1));
   const p=smooth(amount.current),r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=r.width,h=r.height;
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   const style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink').trim(),paper=style.getPropertyValue('--paper').trim(),accent=style.getPropertyValue('--accent').trim(),line=style.getPropertyValue('--line').trim();
   const targetLight=document.documentElement.dataset.theme==='dark'?1:0;light=reduced.matches?targetLight:light+(targetLight-light)*(1-Math.exp(-dt*10));if(Math.abs(light-targetLight)<.003)light=targetLight;
   const key=[w,h,dpr,ink,paper,accent,p,closed.current,angle.current.x,angle.current.y,faceRef.current,light,chrome].join('|');if(key===paintKey)return;paintKey=key;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.globalAlpha=1;drawShell(p,accent,ink,light);
   const cx=worldX-r.left,cy=worldY-r.top,R=originalR,spread=maxSpread*separation(p),font=Math.max(7,Math.min(14,R/12)),cw=font*.61,ch=font;
   function glyph(g:string,x:number,y:number,col=ink,a=1,size=font){ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=a;ctx!.fillText(g,x,y);}
   const open=smooth((p-.16)/.84),scale=Math.min(R*.42,spread*.68)*open,rot=(v:Vec)=>{
    const a=angle.current.x,b=angle.current.y,xx=v[0]*Math.cos(b)+v[2]*Math.sin(b),zz=-v[0]*Math.sin(b)+v[2]*Math.cos(b),yy=v[1]*Math.cos(a)-zz*Math.sin(a);
    return [cx+xx*scale,cy+yy*scale,v[1]*Math.sin(a)+zz*Math.cos(a)] as Vec;
   };
   const projected=verts.map(rot);
   hitFaces.current=faces.map((f,index)=>{const points=f.map(i=>projected[i]);return {index,points,depth:points.reduce((n,v)=>n+v[2],0)/3};}).sort((a,b)=>a.depth-b.depth);
   // Selected face is rendered as a real surface, occluded by nearer faces.
   for(const f of hitFaces.current){if(f.depth<=0)continue;const [a,b,c]=f.points;const minX=Math.min(a[0],b[0],c[0]),maxX=Math.max(a[0],b[0],c[0]),minY=Math.min(a[1],b[1],c[1]),maxY=Math.max(a[1],b[1],c[1]);const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.1)continue;for(let y=minY;y<=maxY;y+=ch)for(let x=minX;x<=maxX;x+=cw){const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;if(u>=0&&v>=0&&u+v<=1)glyph(f.index===faceRef.current?'+':'.',x,y,f.index===faceRef.current?accent:line,open*.75);}}
   const selected=faces[faceRef.current];
   for(const [a,b] of edges){const v=projected[a],u=projected[b],dist=Math.hypot(u[0]-v[0],u[1]-v[1]);const front=(u[2]+v[2])/2>0,marked=selected.includes(a)&&selected.includes(b);
    for(let i=0;i<=dist;i+=Math.max(4,cw)){const f=dist?i/dist:0;glyph(marked?'#':front?'+':'.',v[0]+(u[0]-v[0])*f,v[1]+(u[1]-v[1])*f,marked?accent:ink,open*(front||marked?1:.24));}}
   for(let i=0;i<projected.length;i++){const v=projected[i];glyph('*',v[0],v[1],selected.includes(i)?accent:ink,open*(v[2]>0?1:.36));}
   ctx.globalAlpha=1;c.dataset.splitAmount=String(p);c.dataset.renderer='live-source-canvas';c.dataset.sourceFacing=facing;c.dataset.sourceCenter=worldX.toFixed(2)+','+worldY.toFixed(2);
   if(closed.current&&amount.current===0&&chrome===0){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>callback.current(destination.current));}
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);assembly.restore();root.style.removeProperty('--split-source');if(savedStyle===null)source.removeAttribute('style');else source.setAttribute('style',savedStyle);source.width=originalWidth;source.height=originalHeight;source.getContext('2d')?.drawImage(original,0,0);const holder=source.closest<HTMLElement>('.persistent-ball'),rect=source.getBoundingClientRect(),cuts=holder?.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-rect.left-3,y:b.top-rect.top-2,width:b.width+6,height:b.height+4})):[];prepareBallReturn(source,cuts);delete source.dataset.splitAmount;delete source.dataset.splitSpread;delete source.dataset.splitFacing;delete source.dataset.splitCenter;delete source.dataset.splitAxis;delete source.dataset.splitPose;delete source.dataset.splitSeamNormal;delete root.dataset.splitLive;};
 },[source]);
 const select=(n:number)=>{if(closed.current)return;const i=(n+20)%20;setFace(i);const f=faces[i],v=f.reduce((sum,j)=>[sum[0]+verts[j][0],sum[1]+verts[j][1],sum[2]+verts[j][2]] as Vec,[0,0,0] as Vec);alignFace.current={x:Math.atan2(v[1],Math.hypot(v[0],v[2])),y:Math.atan2(-v[0],v[2])};};
 return <div className="secret-scene" role="dialog" aria-modal="true" aria-label={t('Oracle exploded view','八號球拆解')} data-closing={closing}>
  <header className="scene-bar"><span>~ $ disassemble 8ball</span><button autoFocus onClick={close}>[esc] {t('return','返回')}</button></header>
  <canvas className="split-canvas" ref={canvas} tabIndex={closing?-1:0} aria-label={t('Rotate the twenty-sided die by dragging or arrow keys','拖曳或使用方向鍵旋轉二十面體')}
    onPointerDown={e=>{if(closed.current||!e.isPrimary||e.button!==0)return;alignFace.current=null;drag.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(!drag.current||drag.current.id!==e.pointerId)return;angle.current.y+=(e.clientX-drag.current.x)*.015;angle.current.x+=(e.clientY-drag.current.y)*.015;drag.current={...drag.current,x:e.clientX,y:e.clientY};}}
    onPointerUp={e=>{const d=drag.current;drag.current=null;if(!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>7)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(const f of [...hitFaces.current].reverse()){if(f.depth<=0)continue;const [a,b,c]=f.points,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.1)continue;const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;if(u>=0&&v>=0&&u+v<=1){select(f.index);break;}}}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
    onKeyDown={e=>{if(closed.current)return;if(e.key.startsWith('Arrow')){e.preventDefault();alignFace.current=null;if(e.key==='ArrowLeft')angle.current.y-=.16;if(e.key==='ArrowRight')angle.current.y+=.16;if(e.key==='ArrowUp')angle.current.x-=.16;if(e.key==='ArrowDown')angle.current.x+=.16;}}}/>
  <div className="scene-controls"><label>{t('separation','分離程度')} <input disabled={closing} type="range" min=".05" max="1" step=".01" value={slider} onChange={e=>{if(closed.current)return;const v=Number(e.target.value);setSlider(v);target.current=v;}}/></label><button disabled={closing} onClick={()=>select(face-1)}>[&lt;]</button><span aria-live="polite">{String(face+1).padStart(2,'0')}/20 · {ORACLE_ANSWERS[face][zh?1:0]}</span><button disabled={closing} onClick={()=>select(face+1)}>[&gt;]</button></div>
  <p className="scene-note">{t('Twenty faces. One answer is not inside the die.','二十個面。有一個答案不在骰子裡。')} {face===19&&slider<.25?<a href="#/writing/.answer" onClick={e=>{e.preventDefault();destination.current=e.currentTarget.hash;close();}}>0x2A ↗</a>:null}</p>
 </div>;
}
