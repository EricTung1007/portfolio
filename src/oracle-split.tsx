import {useEffect,useRef,useState} from 'react';
import {ORACLE_ANSWERS} from './ball-behavior.js';
import {readSurface,drawSurface} from './ascii-snapshot.js';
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
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};window.addEventListener('keydown',h,true);return()=>window.removeEventListener('keydown',h,true);},[]);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;
  const surface=readSurface(source),original=document.createElement('canvas'),sr=source?.getBoundingClientRect(),sourceX=Number(source?.dataset.ballCenterX)||((sr?.width??0)/2),sourceY=Number(source?.dataset.ballCenterY)||((sr?.height??0)*.49);if(source){original.width=source.width;original.height=source.height;original.getContext('2d')?.drawImage(source,0,0);}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,paintKey='',light=0;
  function draw(now:number){
   if(!c||!ctx)return;frame=requestAnimationFrame(draw);if(document.hidden){last=0;return;}const dt=Math.min(.05,last?(now-last)/1000:.016);last=now;
   amount.current=reduced.matches?target.current:amount.current+(target.current-amount.current)*(1-Math.exp(-dt*4.6));
   if(Math.abs(amount.current-target.current)<.001)amount.current=target.current;
   if(alignFace.current){const a=alignFace.current,deltaX=Math.atan2(Math.sin(a.x-angle.current.x),Math.cos(a.x-angle.current.x)),deltaY=Math.atan2(Math.sin(a.y-angle.current.y),Math.cos(a.y-angle.current.y));if(reduced.matches||Math.abs(deltaX)+Math.abs(deltaY)<.003){angle.current=a;alignFace.current=null;}else{const f=1-Math.exp(-dt*8);angle.current.x+=deltaX*f;angle.current.y+=deltaY*f;}}
   
   const p=smooth(amount.current),r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=r.width,h=r.height;
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   const style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink').trim(),paper=style.getPropertyValue('--paper').trim(),accent=style.getPropertyValue('--accent').trim(),line=style.getPropertyValue('--line').trim();
   const targetLight=document.documentElement.dataset.theme==='dark'?1:0;light=reduced.matches?targetLight:light+(targetLight-light)*(1-Math.exp(-dt*10));if(Math.abs(light-targetLight)<.003)light=targetLight;
   const key=[w,h,dpr,ink,paper,accent,p,closed.current,angle.current.x,angle.current.y,faceRef.current,light].join('|');if(key===paintKey)return;paintKey=key;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=paper;ctx.globalAlpha=closed.current?p:Math.min(1,amount.current*5);if(closed.current||amount.current<.99)ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
   const radius=Math.min(w*.175,h*.32,135),cx=(sr?sr.left+sourceX-r.left:w/2)*(1-p)+w/2*p,cy=(sr?sr.top+sourceY-r.top:h/2)*(1-p)+h*.48*p;
   const R=(sr?(Number(source?.dataset.ballDiameter)/2||Math.min(sr.width*.345,sr.height*.44)):radius)*(1-p)+radius*p,spread=Math.min(w*.31,R*2.05)*p,font=Math.max(7,Math.min(14,R/12)),cw=font*.61,ch=font;
   function glyph(g:string,x:number,y:number,col=ink,a=1,size=font){ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=a;ctx!.fillText(g,x,y);}
   // A split plane travels through the sphere, then the two shell halves separate.
   for(const side of [-1,1])for(let y=-R;y<=R;y+=ch)for(let x=-R;x<=R;x+=cw){
    const u=x/R,v=y/R,q=u*u+v*v;if(q>1||side*u<0)continue;
    const z=Math.sqrt(1-q),tilt=p*side*.40;
    const xx=x*Math.cos(tilt)+z*R*Math.sin(tilt);
    const shade=clamp(.45+z*.38-u*(.18-light*.3)-v*.20),ramp=' .:-=+*#@';
    const g=ramp[Math.min(ramp.length-1,Math.floor((1-shade*.7)*ramp.length))];
    glyph(g,cx+xx+side*spread,cy+y,ink,Math.min(1,p/.18));
   }
   if(p>.035)for(const side of [-1,1])for(let y=-R;y<=R;y+=ch)for(let z=-R;z<=R;z+=cw){
    if(y*y+z*z>R*R)continue;
    const ring=Math.sqrt(y*y+z*z)/R;
    if(ring<.84&&ring>.67)continue;
    glyph(ring>.90?'#':ring>.84?'+':'.',cx+side*spread+z*Math.sin(p*.40),cy+y,ring>.84?accent:line,p);
   }
   if(p<.18&&source&&original.width){const alpha=1-p/.18;if(surface)drawSurface(ctx,surface,cx,cy,R,alpha,w,h);else{ctx.globalAlpha=alpha;const sw=sr?.width??R*3,sh=sr?.height??R*3;ctx.drawImage(original,cx-sourceX,cy-sourceY,sw,sh);}ctx.globalAlpha=1;}
   const open=smooth((p-.16)/.84),scale=R*.51*open,rot=(v:Vec)=>{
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
   // Liquid and answer window are separate projected character rings.
   for(let i=0;i<48;i++){const a=i*Math.PI/24;glyph(i%4===0?'+':'.',cx+Math.cos(a)*R*.72,cy+Math.sin(a)*R*.21+R*1.03*open,accent,open*.65);}
   if(open>.6){const windowX=cx+spread+R*.45,windowY=cy-R*.23,rr=R*.28;for(let i=0;i<32;i++){const a=i*Math.PI/16;glyph(i%2?'·':'+',windowX+Math.cos(a)*rr,windowY+Math.sin(a)*rr,accent,open);}for(let j=0;j<=8;j++){const a=j/8;glyph(':',windowX-rr*.58*(1-a),windowY+rr*.42-rr*1.08*a,accent,open);glyph(':',windowX+rr*.58*(1-a),windowY+rr*.42-rr*1.08*a,accent,open);glyph('-',windowX-rr*.58+rr*1.16*a,windowY+rr*.42,accent,open);}glyph('01 / SHELL',cx-spread,cy-R-24,accent,open,Math.max(9,font*.85));glyph('02 / WINDOW',cx+spread,cy-R-24,accent,open,Math.max(9,font*.85));glyph('03 / D20',cx,cy+R*1.43,accent,open,Math.max(9,font*.85));}
   ctx.globalAlpha=1;c.dataset.splitAmount=String(p);c.dataset.renderer=surface?'ascii-glyphs':'raster-fallback';
   document.documentElement.style.setProperty('--split-home',String(1-Math.min(1,p*5)));document.documentElement.style.setProperty('--split-source','0');
   if(closed.current&&amount.current===0){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>callback.current(destination.current));}
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);document.documentElement.style.removeProperty('--split-home');document.documentElement.style.removeProperty('--split-source');};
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
