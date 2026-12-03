import {useEffect,useRef,useState} from 'react';
type Lang='en'|'zh';
type BallState='idle'|'loading'|'thinking'|'ready'|'error';
export type BallStream={glyphs:string[];chunks:number};
type Q=[number,number,number,number];
const identity:Q=[0,0,0,1];
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const mul=(a:Q,b:Q):Q=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
function rotation(x:number,y:number,z:number,angle:number):Q{const s=Math.sin(angle/2);return [x*s,y*s,z*s,Math.cos(angle/2)];}
function normalized(q:Q):Q{const n=Math.hypot(...q)||1;return q.map(v=>v/n) as Q;}
function inverseRotate(q:Q,x:number,y:number,z:number){const v=mul(mul([-q[0],-q[1],-q[2],q[3]],[x,y,z,0]),q);return v;}
function slerp(a:Q,b:Q,t:number):Q{let d=a.reduce((v,x,i)=>v+x*b[i],0);let target=b;if(d<0){target=b.map(x=>-x) as Q;d=-d;}if(d>.9995)return normalized(a.map((x,i)=>x+(target[i]-x)*t) as Q);const ang=Math.acos(clamp(d,-1,1)),s=Math.sin(ang);return a.map((x,i)=>(Math.sin((1-t)*ang)*x+Math.sin(t*ang)*target[i])/s) as Q;}
function roll(q:Q,dx:number,dy:number):Q{const length=Math.hypot(dx,dy);return length?normalized(mul(rotation(-dy/length,dx/length,0,length),q)):q;}
function eight(x:number,y:number){
 // Two joined oval strokes, not a screen-space overlay. Coordinates are fixed on the sphere.
 const top=Math.abs(Math.hypot(x/.125,(y+.13)/.144)-1)<.25;
 const bottom=Math.abs(Math.hypot(x/.149,(y-.135)/.16)-1)<.23;
 return top||bottom;
}
const blackRamp=' .,:;-=+*#%@';
export function EightBall({lang,state='idle',stream,roll:rollRequest=0,onRolled}:{lang:Lang;state?:BallState;stream?:BallStream;roll?:number;onRolled?:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),live=useRef({state,stream,onRolled});
 live.current={state,stream,onRolled};
 const pose=useRef({q:identity as Q,dx:0,dy:0,x:0,y:0,vx:0,vy:0,r:140,active:false,id:-1,lastX:0,lastY:0,lastT:0,rollStart:0,rollFrom:identity as Q,rollSettling:false,reset:false});
 const pointer=useRef({x:0,y:0,active:false});
 const [dragging,setDragging]=useState(false),[paused,setPaused]=useState(false);
 const stop=useRef(false);stop.current=paused;
 const [rolling,setRolling]=useState(false);
 const [feedback,setFeedback]=useState('');
 const prevRequest=useRef(rollRequest);
 useEffect(()=>{if(rollRequest===prevRequest.current)return;prevRequest.current=rollRequest;const p=pose.current;p.rollStart=performance.now();p.rollSettling=false;p.active=false;p.vx=0;p.vy=0;setRolling(true);setFeedback(lang==='zh'?'擲球中':'Rolling');},[rollRequest,lang]);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0,time=0,visible=true,ink='',paper='',accent='';
  const readTheme=()=>{const s=getComputedStyle(document.documentElement);ink=s.getPropertyValue('--ink').trim()||'#171917';paper=s.getPropertyValue('--paper').trim()||'#f8f7f3';accent=s.getPropertyValue('--accent').trim()||'#345c42';};
  readTheme();const mo=new MutationObserver(readTheme);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});io.observe(c);
  function draw(now:number){
   frame=requestAnimationFrame(draw);if(!visible||document.hidden||now-last<24)return;
   const dt=last?Math.min(.05,(now-last)/1000):.03;last=now;
   const rect=c!.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   const dpr=Math.min(2,devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
   if(c!.width!==pw||c!.height!==ph){c!.width=pw;c!.height=ph;}
   const ctx=c!.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const p=pose.current,active=live.current.state==='thinking',loading=live.current.state==='loading',still=stop.current||reduced.matches;
   if(!still)time+=dt;
   p.r=Math.min(w*.345,h*.44);const R=p.r;
   if(p.reset){p.q=still?identity:slerp(p.q,identity,Math.min(1,dt*12));if(Math.abs(p.q[3])>.9999){p.q=identity;p.reset=false;}}
   if(p.rollStart){
    const age=(now-p.rollStart)/1000;
    if(reduced.matches||age>=1.15){p.q=identity;p.rollStart=0;p.rollSettling=false;setRolling(false);setFeedback(lang==='zh'?'選擇完成':'Decision made');live.current.onRolled?.();}
    else if(age<.68){p.q=roll(p.q,dt*(8-5*age),dt*2.4);}
    else{if(!p.rollSettling){p.rollFrom=p.q;p.rollSettling=true;}const f=clamp((age-.68)/.47,0,1);p.q=slerp(p.rollFrom,identity,1-(1-f)**3);}
   }else if(!p.active&&!p.reset&&!still){
    p.vx*=Math.exp(-dt*3.5);p.vy*=Math.exp(-dt*3.5);p.q=roll(p.q,p.vx*dt,p.vy*dt);
    // Only the inference state drives a slow autonomous roll.
    if(active||loading)p.q=roll(p.q,dt*(active ? .26 : .10),dt*.08);
   }
   const targetX=p.active?clamp(p.dx*.055,-13,13):0,targetY=p.active?clamp(p.dy*.055,-13,13):0;
   p.x+=(targetX-p.x)*Math.min(1,dt*14);p.y+=(targetY-p.y)*Math.min(1,dt*14);
   const cx=w/2+p.x,cy=h*.49+p.y;
   const size=clamp(w/73,6.6,10.8),cw=size*.61,ch=size*1.13;
   ctx.font='600 '+size+'px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   // Local, aligned field. Near the pointer a handful of dots become more visible;
   // nothing follows the cursor across other sections or the rest of the site.
   const mouse=pointer.current;
   if(!reduced.matches&&mouse.active){
    ctx.fillStyle=accent;
    for(let y=ch;y<h;y+=ch*2.6)for(let x=cw;x<w;x+=cw*5.2){
     const d=Math.hypot(x-mouse.x,y-mouse.y),radial=Math.hypot(x-cx,y-cy);
     if(radial<R*1.08||d>115)continue;
     const falloff=(1-d/115)**2;ctx.globalAlpha=.28*falloff;
     ctx.fillText('.',x+(mouse.x-x)*falloff*.08,y+(mouse.y-y)*falloff*.08);
    }
   }
   // Ray-cast every terminal character cell onto the visible hemisphere. The white
   // disc and number eight are evaluated in object space after inverse quaternion rotation.
   const glyphs=live.current.stream?.glyphs??[];
   const stress=p.active&&!still?Math.min(.035,Math.hypot(p.dx,p.dy)/R*.014):0;
   const stretchX=1+stress,stretchY=1-stress*.55;
   const startX=Math.floor((cx-R*1.10)/cw)*cw,endX=cx+R*1.10,startY=Math.floor((cy-R*1.10)/ch)*ch,endY=cy+R*1.10;
   ctx.fillStyle=ink;
   for(let y=startY;y<endY;y+=ch)for(let x=startX;x<endX;x+=cw){
    const sx=(x-cx)/(R*stretchX),sy=(y-cy)/(R*stretchY),rr=sx*sx+sy*sy;if(rr>=1)continue;
    const z=Math.sqrt(1-rr),o=inverseRotate(p.q,sx,sy,z),disc=o[2]>.855,number=disc&&eight(o[0],o[1]);
    const light=clamp(.38+z*.40-sx*.24-sy*.30,0,1);
    const spec=Math.pow(Math.max(0,z*.83-sx*.38-sy*.39),18);
    const ripple=active&&!still?Math.sin(o[1]*14+o[0]*5-time*7)*.10:0;
    const density=disc&&!number?clamp(.08+(1-light)*.23,.04,.35):clamp(.88-light*.30-spec*.52+ripple,.24,1);
    let glyph=blackRamp[Math.min(blackRamp.length-1,Math.round(density*(blackRamp.length-1)))];
    if(disc&&number)glyph=light>.66?'#':'@';
    if(!disc&&active&&glyphs.length&&((Math.floor(x/cw)*19+Math.floor(y/ch)*13+Math.floor(time*2))%7+7)%7<3){
     glyph=glyphs[((Math.floor(x/cw)*13+Math.floor(y/ch)*17+Math.floor(time*5))%glyphs.length+glyphs.length)%glyphs.length];
    }
    ctx.globalAlpha=disc&&!number ? .76 :clamp(.66+z*.32,.65,1);ctx.fillStyle=ink;ctx.fillText(glyph,x,y,cw*1.02);
   }
   // Sparse character shadow, anchored to the ball instead of emitted particles.
   ctx.fillStyle=ink;for(let i=-16;i<=16;i++){const f=1-(i/17)**2;ctx.globalAlpha=f*.17;ctx.fillText(i%4===0?':':'.',cx+i*R/21,Math.min(h-5,cy+R*1.10));}
   ctx.globalAlpha=1;
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);io.disconnect();mo.disconnect();};
 },[lang]);
 function finish(){const p=pose.current;if(!p.active)return;p.active=false;setDragging(false);setFeedback(lang==='zh'?'已釋放':'Released');}
 function rotateBy(x:number,y:number){const p=pose.current;p.reset=false;p.vx=0;p.vy=0;p.q=roll(p.q,x,y);setFeedback(lang==='zh'?'已旋轉':'Rotated');}
 function reset(){const p=pose.current;p.reset=true;p.vx=0;p.vy=0;setFeedback(lang==='zh'?'已復位':'Reset');}
 const modelLabel={idle:lang==='zh'?'未載入':'not loaded',loading:lang==='zh'?'載入中':'loading',thinking:lang==='zh'?'生成中':'generating',ready:lang==='zh'?'就緒':'ready',error:lang==='zh'?'載入失敗':'error'}[state];
 return <div className="ball-stage">
  <canvas ref={canvas} className={'ball-canvas '+(dragging?'dragging':'')} tabIndex={0} role="img" aria-label={lang==='zh'?'可旋轉的三維 ASCII 八號球':'Interactive 3D ASCII eight ball'}
   onKeyDown={e=>{const keys:Record<string,[number,number]>={ArrowLeft:[-.34,0],ArrowRight:[.34,0],ArrowUp:[0,-.34],ArrowDown:[0,.34]};if(keys[e.key]){e.preventDefault();rotateBy(...keys[e.key]);}if(e.key==='Home'){e.preventDefault();reset();}}}
   onPointerEnter={e=>{const r=e.currentTarget.getBoundingClientRect();pointer.current={x:e.clientX-r.left,y:e.clientY-r.top,active:true};}}
   onPointerLeave={()=>{pointer.current.active=false;}}
   onPointerDown={e=>{if(e.button!==0||rolling)return;const p=pose.current;p.reset=false;p.active=true;p.id=e.pointerId;p.lastX=e.clientX;p.lastY=e.clientY;p.lastT=performance.now();p.dx=0;p.dy=0;p.vx=0;p.vy=0;setDragging(true);setFeedback(lang==='zh'?'旋轉中':'Rolling by hand');e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();pointer.current={x:e.clientX-r.left,y:e.clientY-r.top,active:true};const p=pose.current;if(!p.active||p.id!==e.pointerId)return;const dx=e.clientX-p.lastX,dy=e.clientY-p.lastY,now=performance.now(),dt=Math.max(.012,(now-p.lastT)/1000);p.q=roll(p.q,dx/p.r,dy/p.r);p.vx=clamp(dx/p.r/dt,-8,8);p.vy=clamp(dy/p.r/dt,-8,8);p.dx+=dx;p.dy+=dy;p.lastX=e.clientX;p.lastY=e.clientY;p.lastT=now;}}
   onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}/>
  <div className="ball-controls"><span>{stream?'LFM3 / '+modelLabel:'8BALL / ASCII'}</span><div className="ball-actions"><button onClick={()=>rotateBy(-.55,0)} aria-label={lang==='zh'?'左轉':'Rotate left'} disabled={rolling}>[&lt;]</button><button onClick={()=>rotateBy(.55,0)} aria-label={lang==='zh'?'右轉':'Rotate right'} disabled={rolling}>[&gt;]</button><button onClick={reset} disabled={rolling}>{lang==='zh'?'復位':'reset'}</button><button aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?(lang==='zh'?'繼續':'resume'):(lang==='zh'?'暫停':'hold')}</button></div>{stream&&<span>{stream.chunks} {lang==='zh'?'串流片段':'deltas'}</span>}</div>
  <p className="ball-help" aria-live="polite">{feedback|| (lang==='zh'?'拖曳旋轉 / 方向鍵':'drag to roll / arrow keys')}</p>
 </div>;
}
