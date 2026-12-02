import { useEffect, useRef, useState } from 'react';
export type StreamField={glyphs:string[];chunks:number};
type OrbState = 'idle'|'loading'|'thinking'|'ready'|'error';
const glyphs = ' .,:;+=*#%@';
const GOLDEN = Math.PI*(3-Math.sqrt(5));
const points=Array.from({length:4800},(_,i)=>{
  const y=1-2*(i+.5)/4800,r=Math.sqrt(1-y*y),a=i*GOLDEN;
  return {x:r*Math.cos(a),y,z:r*Math.sin(a)};
});
function fit(canvas:HTMLCanvasElement){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
  const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const ctx=canvas.getContext('2d');ctx?.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w,h};
}
function ink(){return getComputedStyle(document.documentElement).getPropertyValue('--ascii-art').trim()||'#b6d4a8';}
export function AsciiOrb({state,variant='core',stream,language='en'}:{state:OrbState;variant?:'core'|'landscape';stream?:StreamField;language?:'en'|'zh'}){
  const ref=useRef<HTMLCanvasElement>(null),live=useRef(state);live.current=state;
  const field=useRef(stream);field.current=stream;
  const [paused,setPaused]=useState(false);const pause=useRef(false);pause.current=paused;
  const touch=useRef({x:.5,y:.5,at:-10000});
  const [pulses,setPulses]=useState(0);
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0,last=-1000,visible=true,time=0,previous=0,seen=0;
    const emitted:Array<{glyph:string;at:number;angle:number}>=[];
    const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});
    io.observe(canvas);
    function draw(now:number){
      frame=requestAnimationFrame(draw);
      if(!visible||document.hidden||now-last<(reduced.matches?1000:42))return;
      const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
      if(!pause.current&&!reduced.matches)time+=dt;
      last=now;
      const {ctx,w,h}=fit(canvas!);if(!ctx)return;
      ctx.clearRect(0,0,w,h);
      if(variant==='landscape'){
        drawLandscape(ctx,w,h,time,ink(),touch.current,now,reduced.matches||pause.current);
        return;
      }
      const s=live.current,busy=s==='thinking',loading=s==='loading';
      const t=time,speed=busy ? .72 : loading ? .38 : .16;
      const a=t*speed,c=Math.cos(a),sn=Math.sin(a),tilt=.24;
      const font=Math.max(5.5,Math.min(9.5,w/56)),cw=font*.62,ch=font*1.12;
      const cols=Math.max(1,Math.floor(w/cw)),rows=Math.max(1,Math.floor(h/ch));
      const depth=new Float32Array(cols*rows);depth.fill(-Infinity);
      const shade=new Float32Array(cols*rows);
      const radius=Math.min(w,h)*.36,cy=h*.46+Math.sin(t*1.1)*h*.018;
      const hit=touch.current,age=(now-hit.at)/1000,pulse=!reduced.matches&&!pause.current&&age>=0&&age<1.5?Math.exp(-age*2):0;
      const data=field.current,actual=data?.glyphs??[];
      if((data?.chunks??0)<seen){seen=0;emitted.length=0;}
      if(data&&data.chunks>seen){
        if(!pause.current&&!reduced.matches)for(const glyph of actual.slice(-Math.min(10,Math.max(1,data.chunks-seen)*2)))emitted.push({glyph,at:t,angle:Math.random()*Math.PI*2});
        seen=data.chunks;
      }
      while(emitted.length>36)emitted.shift();
      for(const p of points){
        const theta=Math.atan2(p.z,p.x),wave=Math.sin(p.y*12+theta*3-t*(busy?5:1.6)),cross=Math.sin(theta*7-p.y*8+t*2);
        const amp=busy ? .105 : loading ? .055 : .016,r=1+amp*(wave*.75+cross*.25)+pulse*.085*Math.sin(12*p.y-age*11+hit.x*5);
        const x=(p.x*c-p.z*sn)*r,z0=(p.x*sn+p.z*c)*r;
        const y=p.y*r*Math.cos(tilt)-z0*Math.sin(tilt),z=p.y*r*Math.sin(tilt)+z0*Math.cos(tilt);
        if(z<-.12)continue;
        const ix=Math.floor((w/2+x*radius)/cw),iy=Math.floor((cy+y*radius)/ch);
        if(ix<0||ix>=cols||iy<0||iy>=rows)continue;
        const idx=iy*cols+ix;if(z<depth[idx])continue;
        depth[idx]=z;shade[idx]=Math.max(0,Math.min(1,.28+.6*z-.18*x-.13*y+(busy ? .18 : .08)*wave));
      }
      ctx.font=font+'px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink();
      for(let i=0;i<depth.length;i++)if(depth[i]>-Infinity){
        const v=shade[i];ctx.globalAlpha=.22+.78*v;
        const sampled=actual.length>0&&((i*17+Math.floor(t*3))%7)<(busy?4:2);
        const glyph=sampled?actual[(i*13+Math.floor(t*9))%actual.length]:glyphs[Math.min(glyphs.length-1,Math.floor(v*(glyphs.length-2))+1)];
        ctx.fillText(glyph,(i%cols+.5)*cw,(Math.floor(i/cols)+.5)*ch,cw*1.05);
      }
      // A broken, character-based shadow makes the core read as hovering.
      for(let i=0;i<35;i++){
        const x=(i-17)/17;
        ctx.globalAlpha=.12*(1-x*x);
        ctx.fillText(i%3===0?':':'.',w/2+x*radius*.85,h*.9+Math.sin(x*6)*1.5);
      }
      if(busy||loading){
        for(let i=0;i<(busy?44:20);i++){
          const angle=i*GOLDEN+t*(i%2 ? .35 : -.24),dist=radius*(1.12+.24*Math.sin(i*4.1+t*2)**2);
          ctx.globalAlpha=.18+.43*(.5+.5*Math.sin(i+t*3));
          ctx.fillText(i%5===0?'+':i%3===0?':':'.',w/2+Math.cos(angle)*dist,cy+Math.sin(angle)*dist*.88);
        }
      }
      for(let i=emitted.length-1;i>=0;i--){
        const e=emitted[i],elapsed=t-e.at;if(elapsed>1.5){emitted.splice(i,1);continue;}
        const a=e.angle+elapsed*.8,dist=radius*(1.4-.36*Math.min(1,elapsed));
        ctx.globalAlpha=Math.min(1,.2+elapsed*3)*(1-elapsed/1.5);
        ctx.fillText(e.glyph,w/2+Math.cos(a)*dist,cy+Math.sin(a)*dist);
      }
      ctx.globalAlpha=1;
    }
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);io.disconnect();};
  },[variant]);
  const zh=language==='zh';
  const pulse=(x=.5,y=.5)=>{touch.current={x,y,at:performance.now()};setPulses(n=>n+1);};
  return <div className="ascii-instrument">
    <div className="ascii-touch-surface" onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();pulse((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);}}>
      <canvas className="ascii-orb" ref={ref} aria-hidden="true"/>
    </div>
    <div className="ascii-instrument-controls">
      <button type="button" onClick={()=>pulse()}>{zh?'[ + ] 脈衝':'[ + ] PULSE'}</button>
      <button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?(zh?'[ > ] 繼續':'[ > ] RESUME'):(zh?'[ || ] 暫停':'[ || ] HOLD')}</button>
      <span aria-live="polite" className="ascii-pulse-count">{String(pulses).padStart(2,'0')} {zh?'次脈衝':'PULSES'}</span>
    </div>
    {variant==='core'&&<div className="ascii-stream-count" aria-label={zh?'模型串流片段數':'Model stream fragments'}>{zh?'模型串流':'LIVE STREAM'} / {String(stream?.chunks??0).padStart(3,'0')} {zh?'片段':'DELTAS'}</div>}
  </div>;
}

// Original generative study: moon, tidal interference, sparse stars.
// Motifs researched in ASCII Magic's Moonlit Sea, Lit Sphere and Wave Divider.
function drawLandscape(ctx:CanvasRenderingContext2D,w:number,h:number,t:number,color:string,hit:{x:number;y:number;at:number},now:number,staticMode:boolean){
  const font=Math.max(5.5,Math.min(9,w/69)),cw=font*.62,ch=font*1.15;
  const cols=Math.floor(w/cw),rows=Math.floor(h/ch),horizon=h*.67;
  const radius=Math.min(w,h)*.235,mx=w*.56,my=h*.36;
  const ramp=' .,:;=+*#%@';
  ctx.font=font+'px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const x=(col+.5)*cw,y=(row+.5)*ch,dx=(x-mx)/radius,dy=(y-my)/radius;
    const d=dx*dx+dy*dy;
    let v=0,alpha=0;
    if(d<1){
      const z=Math.sqrt(1-d),diff=Math.max(0,-.5*dx-.57*dy+.65*z);
      const bands=.5+.5*Math.sin(11*dy+4*dx+3*z+t*.38);
      const detail=.5+.5*Math.sin(25*dx+7*dy+Math.sin(dy*19));
      v=.12+.63*diff+.14*bands+.09*detail;
      alpha=.35+.65*diff;
    }else if(y>horizon){
      const depth=(y-horizon)/(h-horizon),u=(x-w*.5)/w;
      const age=(now-hit.at)/1000,dist=Math.hypot((x/w-hit.x)*1.2,y/h-hit.y),ring=!staticMode&&age>=0&&age<2?Math.sin(48*(dist-age*.42))*Math.exp(-Math.pow((dist-age*.42)*8,2))*Math.exp(-age):0;
      const wave=Math.sin(u*(34-18*depth)+depth*31-t*.85)+.65*Math.sin(u*23-depth*18+t*.55)+ring*1.6;
      const reflection=Math.exp(-Math.pow((x-mx)/(w*(.035+.14*depth)),2));
      v=Math.max(0,(wave+.2)*.27+reflection*.49);
      alpha=.23+reflection*.5+depth*.12;
      if(v<.14)continue;
    }else{
      const hash=((Math.sin(col*127.1+row*311.7)*43758.5453)%1+1)%1;
      if(hash>.992){v=.4+hash*.48;alpha=.23+.25*Math.sin(col+t*.4)**2;}
      else if(Math.abs(d-1)<.075 && (row+col)%3===0){v=.35;alpha=.24;}
      else continue;
    }
    ctx.globalAlpha=alpha;
    ctx.fillText(ramp[Math.max(1,Math.min(ramp.length-1,Math.floor(v*(ramp.length-1))))],x,y);
  }
  ctx.globalAlpha=.3;ctx.fillText('+',w*.095,h*.095);ctx.fillText('+',w*.905,h*.095);
  ctx.globalAlpha=1;
}

type Particle={x:number;y:number;vx:number;vy:number;life:number;char:string};
export function CursorField(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    const fine=matchMedia('(pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let x=-500,y=-500,tx=-500,ty=-500,active=false,frame=0,last=0,spawn=0,opacity=0;
    const particles:Particle[]=[];
    const interactive='a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[role="button"]';
    function move(e:PointerEvent){
      if(e.pointerType==='touch'||!fine.matches||reduced.matches)return;
      if(!active){x=e.clientX;y=e.clientY;}
      tx=e.clientX;ty=e.clientY;active=true;
      const target=e.target instanceof Element?e.target.closest(interactive):null;
      if(target instanceof HTMLElement){
        const r=target.getBoundingClientRect();
        target.style.setProperty('--hit-x',e.clientX-r.left+'px');target.style.setProperty('--hit-y',e.clientY-r.top+'px');
      }
      if(performance.now()-spawn>32){
        spawn=performance.now();
        particles.push({x:tx,y:ty,vx:(Math.random()-.5)*.55,vy:-.35,life:.52,char:'.'});
      }
    }
    function click(e:PointerEvent){
      if(reduced.matches||!(e.target instanceof Element)||!e.target.closest(interactive))return;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,vel=1+Math.random()*1.5;
        particles.push({x:e.clientX,y:e.clientY,vx:Math.cos(a)*vel,vy:Math.sin(a)*vel,life:1,char:i%3?'.':'+'});
      }
    }
    function leave(){active=false;}
    function draw(now:number){
      frame=requestAnimationFrame(draw);
      if(now-last<30||document.hidden)return;
      last=now;
      if(!active&&opacity<.01&&particles.length===0)return;
      const {ctx,w,h}=fit(canvas!);if(!ctx)return;
      ctx.clearRect(0,0,w,h);
      if(reduced.matches){particles.length=0;return;}
      opacity+=(Number(active&&fine.matches)-opacity)*.18;
      x+=(tx-x)*.24;y+=(ty-y)*.24;
      const color=ink();ctx.fillStyle=color;ctx.font='11px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
      if(opacity>.015){
        const halo=ctx.createRadialGradient(x,y,0,x,y,76);halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
        ctx.globalAlpha=.075*opacity;ctx.fillStyle=halo;ctx.fillRect(x-76,y-76,152,152);ctx.fillStyle=color;
        for(let i=0;i<23;i++){
          const a=i*GOLDEN+now*.00045,r=13+38*(.5+.5*Math.sin(i*5.3+now*.001));
          ctx.globalAlpha=opacity*(.13+.25*(1-r/55));
          ctx.fillText(i%7===0?'+':'.',x+Math.cos(a)*r,y+Math.sin(a)*r);
        }
      }
      while(particles.length>85)particles.shift();
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.life-=.065;
        if(p.life<=0){particles.splice(i,1);continue;}
        ctx.globalAlpha=p.life*.65;ctx.fillText(p.char,p.x,p.y);
      }
      ctx.globalAlpha=1;
    }
    window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',click,{passive:true});
    document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',click);document.documentElement.removeEventListener('pointerleave',leave);window.removeEventListener('blur',leave);};
  },[]);
  return <canvas ref={ref} className="ascii-cursor-field" aria-hidden="true"/>;
}
