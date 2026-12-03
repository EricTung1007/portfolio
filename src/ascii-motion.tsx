import {useEffect,useRef,useState} from 'react';
export type StreamField={glyphs:string[];chunks:number};
type OrbState='idle'|'loading'|'thinking'|'ready'|'error';
const TAU=2*Math.PI,GOLDEN=Math.PI*(3-Math.sqrt(5)),RAMP=' .,:;-=+*#%@';
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const points=Array.from({length:6200},(_,i)=>{const y=1-2*(i+.5)/6200,r=Math.sqrt(1-y*y),a=i*GOLDEN;return {x:r*Math.cos(a),y,z:r*Math.sin(a),theta:a};});
function fit(canvas:HTMLCanvasElement){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(1,rect.width),h=Math.max(1,rect.height);
 const pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 const ctx=canvas.getContext('2d');ctx?.setTransform(dpr,0,0,dpr,0,0);return {ctx,w,h};
}
function ink(){return getComputedStyle(document.documentElement).getPropertyValue('--ascii-art').trim()||'#1249ad';}
type Drag={active:boolean;id:number;x:number;y:number;lastX:number;lastY:number;startX:number;startY:number;dx:number;dy:number;mode:'pull'|'rotate'};
export function AsciiOrb({state,stream,language='en'}:{state:OrbState;stream?:StreamField;language?:'en'|'zh'}){
 const canvas=useRef<HTMLCanvasElement>(null),live=useRef(state),field=useRef(stream);
 live.current=state;field.current=stream;
 const [paused,setPaused]=useState(false),[shape,setShape]=useState<'sphere'|'torus'>('sphere'),[dragging,setDragging]=useState(false);
 const settings=useRef({paused:false,shape:shape});settings.current={paused,shape};
 const drag=useRef<Drag>({active:false,id:-1,x:0,y:0,lastX:0,lastY:0,startX:0,startY:0,dx:0,dy:0,mode:'pull'});
 const physics=useRef({ax:0,ay:0,vx:0,vy:0,px:0,py:0,pvx:0,pvy:0,morph:0,pulse:-10000});
 const [interaction,setInteraction]=useState('');
 useEffect(()=>{
  const c=canvas.current;if(!c)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,last=0,time=0,visible=true,seen=0;
  const incoming:{glyph:string;born:number;angle:number}[]=[];
  const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});io.observe(c);
  function draw(now:number){
   raf=requestAnimationFrame(draw);if(!visible||document.hidden||now-last<28)return;
   const dt=last?Math.min(.06,(now-last)/1000):.033;last=now;
   const {ctx,w,h}=fit(c!);if(!ctx)return;ctx.clearRect(0,0,w,h);
   const p=physics.current,d=drag.current,s=live.current,busy=s==='thinking',loading=s==='loading',frozen=settings.current.paused||reduced.matches;
   if(!frozen)time+=dt;
   const desired=settings.current.shape==='torus'?1:0;p.morph+=reduced.matches?(desired-p.morph):(desired-p.morph)*Math.min(1,dt*8);
   if(!frozen){
     if(!d.active){p.vx*=Math.exp(-dt*2.7);p.vy*=Math.exp(-dt*2.7);p.ax+=p.vx*dt+(busy ? .38 : .12)*dt;p.ay+=p.vy*dt;}
     const tx=d.active&&d.mode==='pull'?clamp(d.dx,-w*.34,w*.34):0,ty=d.active&&d.mode==='pull'?clamp(d.dy,-h*.26,h*.26):0;
     p.pvx+=(tx-p.px)*dt*100;p.pvy+=(ty-p.py)*dt*100;p.pvx*=Math.exp(-dt*11);p.pvy*=Math.exp(-dt*11);p.px+=p.pvx*dt;p.py+=p.pvy*dt;
   }else if(reduced.matches){p.px=0;p.py=0;p.pvx=0;p.pvy=0;}
   const radius=Math.min(w*.30,h*.34),cx=w/2+p.px*.42,cy=h*.48+p.py*.42+(frozen?0:Math.sin(time*1.5)*4);
   const angle=p.ax,tilt=p.ay+.25,ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
   const font=clamp(w/76,6.5,11),cw=font*.62,ch=font*1.16,cols=Math.ceil(w/cw),rows=Math.ceil(h/ch);
   const depth=new Float32Array(cols*rows);depth.fill(-Infinity);const shade=new Float32Array(cols*rows);
   const length=Math.hypot(p.px,p.py),dirX=length?p.px/length:0,dirY=length?p.py/length:0,stretch=clamp(length/radius,0,1.4)*.38;
   const age=(now-p.pulse)/1000,pulse=!frozen&&age>=0&&age<1.8?Math.exp(-age*2.5):0;
   const t=time,actual=field.current?.glyphs??[],count=field.current?.chunks??0;
   if(count<seen){seen=0;incoming.length=0;}
   if(count>seen){if(!frozen)for(const glyph of actual.slice(-Math.min(10,Math.max(1,count-seen)*2)))incoming.push({glyph,born:t,angle:Math.random()*TAU});seen=count;}
   while(incoming.length>42)incoming.shift();
   for(let i=0;i<points.length;i++){
    const q=points[i],u=q.theta,v=TAU*((i*.7548776662466927)%1),tube=.33,ring=.65;
    const m=p.morph,xx=q.x*(1-m)+(ring+tube*Math.cos(v))*Math.cos(u)*m,yy=q.y*(1-m)+tube*Math.sin(v)*m,zz=q.z*(1-m)+(ring+tube*Math.cos(v))*Math.sin(u)*m;
    const wave=Math.sin(yy*12+Math.atan2(zz,xx)*3-t*(busy?5:1.6)),amp=busy ? .1 : loading ? .045 : .012;
    const r=1+amp*wave+pulse*.11*Math.sin(yy*13-age*11);
    let x=(xx*ca-zz*sa)*r,z0=(xx*sa+zz*ca)*r,y=(yy*ct-z0*st)*r,z=(yy*st+z0*ct)*r;
    const along=x*dirX+y*dirY;x+=along*dirX*stretch;y+=along*dirY*stretch;
    const scale=1+.10*z,ix=Math.floor((cx+x*radius*scale)/cw),iy=Math.floor((cy+y*radius*scale)/ch);
    if(ix<0||ix>=cols||iy<0||iy>=rows)continue;const idx=iy*cols+ix;if(z<depth[idx])continue;depth[idx]=z;
    shade[idx]=clamp(.36+.51*z-.19*x-.15*y+(busy ? .16 : .04)*wave,0,1);
   }
   ctx.font=font+'px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink();
   for(let i=0;i<depth.length;i++)if(depth[i]>-Infinity){const v=shade[i];if(v<.12)continue;ctx.globalAlpha=.20+.80*v;
    const sampled=actual.length>0&&((i*17+Math.floor(t*3))%7)<(busy?5:2);
    const char=sampled?actual[(i*13+Math.floor(t*9))%actual.length]:RAMP[Math.min(RAMP.length-1,Math.floor(v*(RAMP.length-2))+1)];
    ctx.fillText(char,(i%cols+.5)*cw,(Math.floor(i/cols)+.5)*ch,cw*1.1);
   }
   if(!frozen)for(let i=incoming.length-1;i>=0;i--){const a=incoming[i],elapsed=t-a.born;if(elapsed>1.4){incoming.splice(i,1);continue;}const angle=a.angle+elapsed*.6,dist=radius*(1.55-.62*Math.min(1,elapsed));ctx.globalAlpha=.8*(1-elapsed/1.4);ctx.fillText(a.glyph,cx+Math.cos(angle)*dist,cy+Math.sin(angle)*dist);}
   ctx.globalAlpha=1;
  }
  raf=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(raf);io.disconnect();};
 },[]);
 const zh=language==='zh',labels={idle:zh?'模型尚未載入':'Model not loaded',loading:zh?'正在載入模型':'Loading model',thinking:zh?'正在生成':'Generating',ready:zh?'模型就緒':'Model ready',error:zh?'模型錯誤':'Model error'};
 const pulse=()=>{physics.current.pulse=performance.now();setInteraction(zh?'脈衝':'Pulse');};
 const end=()=>{drag.current.active=false;setDragging(false);setInteraction(zh?'已釋放':'Released');};
 const rotate=(amount:number)=>{physics.current.ax+=amount;setInteraction(zh?'旋轉':'Rotated');};
 return <section className="ascii-instrument" aria-label={zh?'可互動的模型生成視覺化':'Interactive model visualization'}>
   <div className={'ascii-touch-surface '+(dragging?'ascii-dragging':'')} onPointerDown={e=>{if(e.button!==0)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;drag.current={active:true,id:e.pointerId,x,y,lastX:e.clientX,lastY:e.clientY,startX:e.clientX,startY:e.clientY,dx:0,dy:0,mode:e.shiftKey?'rotate':'pull'};physics.current.pulse=performance.now();setDragging(true);setInteraction(zh?'已抓取':'Grabbed');e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const d=drag.current;if(!d.active||e.pointerId!==d.id)return;const p=physics.current,dx=e.clientX-d.lastX,dy=e.clientY-d.lastY;d.dx=e.clientX-d.startX;d.dy=e.clientY-d.startY;p.ax+=dx*.014;p.ay+=dy*.014;p.vx=clamp(dx*.35,-8,8);p.vy=clamp(dy*.35,-8,8);d.lastX=e.clientX;d.lastY=e.clientY;}} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={()=>{if(drag.current.active)end();}}><canvas ref={canvas} className="ascii-orb" aria-hidden="true"/></div>
   <div className="orb-meta"><span role="status" className={'orb-status '+state}><span aria-hidden="true">{state==='ready'?'[+]':state==='error'?'[!]':state==='thinking'?'[~]':'[ ]'}</span> {labels[state]}</span><span>{zh?'串流片段':'Stream fragments'} / {String(stream?.chunks??0).padStart(3,'0')}</span></div>
   <div className="orb-controls" aria-label={zh?'視覺化控制':'Visualization controls'}>
     <button type="button" onClick={()=>{setShape(s=>s==='sphere'?'torus':'sphere');setInteraction(zh?'已變形':'Shape changed');}}>{shape==='sphere'?'( O )':'( @ )'} {zh?'變形':'Morph'}</button>
     <button type="button" onClick={()=>rotate(-Math.PI/4)} aria-label={zh?'左轉':'Rotate left'}>[&lt;]</button>
     <button type="button" onClick={()=>rotate(Math.PI/4)} aria-label={zh?'右轉':'Rotate right'}>[&gt;]</button>
     <button type="button" onClick={pulse}>[+] {zh?'脈衝':'Pulse'}</button>
     <button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?'[>]':'[||]'} {paused?(zh?'繼續':'Resume'):(zh?'暫停':'Hold')}</button>
   </div>
   <p className="orb-hint"><span>{zh?'拖曳：拉伸、旋轉；放開：彈性回復。':'Drag to stretch and rotate. Release to spring back.'}</span><span role="status">{interaction}</span></p>
 </section>;
}
// Quiet ambient field: pre-existing evenly distributed glyphs are attracted toward the pointer.
// A damped spring returns each to its original position. Nothing is emitted by the cursor.
type Particle={x:number;y:number;homeX:number;homeY:number;vx:number;vy:number;glyph:string};
export function CursorField(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const c=ref.current;if(!c)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer: fine)');
  let frame=0,last=0,width=0,height=0,active=false,px=0,py=0,energy=1,press=0;
  const observer=new MutationObserver(()=>{energy=1;});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  let particles:Particle[]=[];
  function rebuild(w:number,h:number){width=w;height=h;particles=[];const spacing=w<700?47:43;const cols=Math.ceil(w/spacing),rows=Math.ceil(h/spacing);
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const n=x+y*cols,rx=(Math.sin(n*12.9898+7.1)*43758.5453)%1,ry=(Math.sin(n*78.233+3)*29632.27)%1;const hx=(x+.5)*spacing+rx*spacing*.28,hy=(y+.5)*spacing+ry*spacing*.28;particles.push({x:hx,y:hy,homeX:hx,homeY:hy,vx:0,vy:0,glyph:n%17===0?'+':'.'});}
  }
  function move(e:PointerEvent){if(e.pointerType==='touch'||!fine.matches||reduced.matches)return;active=true;px=e.clientX;py=e.clientY;energy=1;}
  function leave(){active=false;energy=1;}
  function down(e:PointerEvent){if(e.pointerType==='touch'||reduced.matches)return;px=e.clientX;py=e.clientY;press=1;energy=1;}
  function draw(now:number){frame=requestAnimationFrame(draw);if(document.hidden||now-last<32)return;const dt=last?Math.min(.065,(now-last)/1000):.033;last=now;
   const {ctx,w,h}=fit(c!);if(!ctx)return;if(w!==width||h!==height){rebuild(w,h);energy=1;}
   if(!active&&energy<.003)return;
   ctx.clearRect(0,0,w,h);ctx.fillStyle=ink();ctx.font='11px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   const off=reduced.matches||!fine.matches;let moving=0;press*=Math.exp(-dt*6);
   for(const p of particles){
    const dx=px-p.x,dy=py-p.y,d=Math.hypot(dx,dy),reach=150+press*35,weight=active&&!off?Math.max(0,1-d/reach):0;
    const fx=weight*weight*(900+press*600),distance=Math.max(15,d);
    if(off){p.x=p.homeX;p.y=p.homeY;p.vx=0;p.vy=0;}else{p.vx+=( (p.homeX-p.x)*23+dx/distance*fx)*dt;p.vy+=((p.homeY-p.y)*23+dy/distance*fx)*dt;p.vx*=Math.exp(-dt*8);p.vy*=Math.exp(-dt*8);p.x+=p.vx*dt;p.y+=p.vy*dt;}
    moving+=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.x-p.homeX)+Math.abs(p.y-p.homeY);
    ctx.globalAlpha=.16+weight*.39;ctx.fillText(p.glyph,p.x,p.y);
   }
   ctx.globalAlpha=1;energy=active?1:Math.min(1,moving/Math.max(1,particles.length));
  }
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',down,{passive:true});document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
  frame=requestAnimationFrame(draw);return()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',down);document.documentElement.removeEventListener('pointerleave',leave);window.removeEventListener('blur',leave);};
 },[]);
 return <canvas className="ascii-cursor-field" ref={ref} aria-hidden="true"/>;
}
