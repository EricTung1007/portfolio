import {useEffect,useRef,useState} from 'react';
import {W,H,R,POCKET,pockets,rack,shoot,step,place,canPlace,remaining,computerShot,computerPlacement,type Match} from './billiards-engine.js';
type Lang='en'|'zh';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const ease=(x:number)=>1-Math.pow(1-clamp(x,0,1),4);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function Billiards({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),match=useRef<Match>(rack()),aim=useRef({angle:0,power:.72,x:220,y:250}),drag=useRef<{x:number;y:number;angle:number}|null>(null);
 const [,setVersion]=useState(0),[power,setPower]=useState(.72),[closing,setClosing]=useState(false),[solo,setSolo]=useState(true);
 const cpu=useRef(true),cpuAt=useRef(0);cpu.current=solo;
 const closeRef=useRef(false),callback=useRef(onClose);callback.current=onClose;
 const sourceImage=useRef<{canvas:HTMLCanvasElement;rect:DOMRect}|null>(null);
 const frameGeometry=useRef({scale:1,x:0,y:0});
 const update=()=>setVersion(v=>v+1);const m=match.current;
 const zh=lang==='zh',t=(en:string,cn:string)=>zh?cn:en;
 const close=()=>{if(closeRef.current)return;closeRef.current=true;setClosing(true);};
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};window.addEventListener('keydown',h,true);return()=>window.removeEventListener('keydown',h,true);},[]);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;
  if(source&&source.width&&source.height){const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;copy.getContext('2d')?.drawImage(source,0,0);sourceImage.current={canvas:copy,rect:source.getBoundingClientRect()};}
  let raf=0,last=0,acc=0,started=0,out=0,outStart=1,lastProgress=0,prev='';const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now:number){
   raf=requestAnimationFrame(draw);if(!c||!ctx)return;
   if(!started)started=now;if(closeRef.current&&!out){out=now;outStart=lastProgress;}
   const dur=reduced.matches?1:1500,elapsed=out?outStart*(1-clamp((now-out)/Math.max(1,dur*outStart),0,1)):clamp((now-started)/dur,0,1),zoom=clamp((elapsed-.23)/.77,0,1),p=ease(zoom);lastProgress=elapsed;
   if(out&&elapsed===0){cancelAnimationFrame(raf);callback.current();return;}
   const r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
   if(c.width!==Math.round(r.width*dpr)||c.height!==Math.round(r.height*dpr)){c.width=Math.round(r.width*dpr);c.height=Math.round(r.height*dpr);}
   const w=r.width,h=r.height,style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink').trim(),paper=style.getPropertyValue('--paper').trim(),accent=style.getPropertyValue('--accent').trim(),line=style.getPropertyValue('--line').trim();
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=paper;ctx.globalAlpha=clamp(elapsed/.27,0,1);ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
   const s=Math.max(.05,Math.min((w-30)/W,(h-38)/H)),eight=match.current.balls.find(b=>b.id===8)!;
   const src=sourceImage.current?.rect,initialRadius=src?(Number(source?.dataset.ballDiameter)/2||Math.min(src.width*.345,src.height*.44)):Math.min(w,h)*.22;
   const startScale=Math.max(s,initialRadius/R),scale=mix(startScale,s,p);
   const startX=src?src.left+src.width/2-r.left:w/2,startY=src?src.top+src.height*.49-r.top:h/2;
   const x=mix(startX,w/2,p)-mix(eight.x,W/2,p)*scale,y=mix(startY,h/2,p)-mix(eight.y,H/2,p)*scale;
   frameGeometry.current={scale,x,y};
   const matchNow=match.current;
   if(cpu.current&&matchNow.player===1&&elapsed===1&&!out&&!document.hidden&&(matchNow.phase==='aim'||matchNow.phase==='place')){
    if(!cpuAt.current)cpuAt.current=now;
    if(now-cpuAt.current>650){cpuAt.current=now;if(matchNow.phase==='place'){const pos=computerPlacement(matchNow);if(pos)place(matchNow,pos.x,pos.y);}else{const plan=computerShot(matchNow);if(plan){matchNow.called=plan.called;aim.current.angle=plan.angle;aim.current.power=plan.power;setPower(plan.power);shoot(matchNow,plan.angle,plan.power);}}}
   }else cpuAt.current=0;
   if(!document.hidden&&elapsed===1&&!out){acc+=Math.min(.05,last?(now-last)/1000:0);while(acc>=1/240){step(matchNow,1/240);acc-=1/240;}}else acc=0;last=now;
   const sig=matchNow.phase+matchNow.player+matchNow.message+matchNow.balls.filter(b=>b.down).map(b=>b.id).join(',');if(sig!==prev){prev=sig;setVersion(v=>v+1);}
   const font=Math.max(7,Math.min(16,scale*8)),cw=font*.61,ch=font*1.06;
   const tx=(v:number)=>x+v*scale,ty=(v:number)=>y+v*scale;
   const glyph=(g:string,px:number,py:number,col=ink,alpha=1,size=font)=>{ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=alpha;ctx!.fillText(g,px,py);};
   const reveal=clamp((zoom-.07)/.70,0,1);
   if(reveal>0){
    for(let u=0;u<=W;u+=cw/scale){glyph('=',tx(u),ty(-R),line,reveal);glyph('=',tx(u),ty(H+R),line,reveal);}
    for(let v=0;v<=H;v+=ch/scale){glyph('|',tx(-R),ty(v),line,reveal);glyph('|',tx(W+R),ty(v),line,reveal);}
    for(const [px,py] of pockets){const rr=POCKET*scale;for(let dy=-rr;dy<=rr;dy+=ch)for(let dx=-rr;dx<=rr;dx+=cw)if(Math.hypot(dx,dy)<rr)glyph(Math.hypot(dx,dy)<rr*.65?'#':':',tx(px)+dx,ty(py)+dy,accent,reveal);}
    for(let u=1;u<8;u++){glyph('+',tx(u*W/8),ty(-25),accent,reveal*.8);glyph('+',tx(u*W/8),ty(H+25),accent,reveal*.8);}
    for(let v=1;v<4;v++){glyph('+',tx(-25),ty(v*H/4),accent,reveal*.8);glyph('+',tx(W+25),ty(v*H/4),accent,reveal*.8);}
   }
   const ball=(id:number,bx:number,by:number,opacity:number)=>{
    const rad=R*scale,px=tx(bx),py=ty(by);if(px+rad<0||py+rad<0||px-rad>w||py-rad>h)return;
    const f=Math.max(4,Math.min(rad*.45,18)),dx=f*.61,dy=f;
    if(rad>=10)for(let yy=-rad;yy<=rad;yy+=dy)for(let xx=-rad;xx<=rad;xx+=dx){const q=(xx*xx+yy*yy)/(rad*rad);if(q>1)continue;const z=Math.sqrt(1-q),light=clamp(.5+z*.4-xx/rad*.2-yy/rad*.25,0,1);const stripe=id>8&&Math.abs(yy)>rad*.48;const ramp=id===0||stripe?' .:-=':'.:-=+*#@';glyph(ramp[Math.min(ramp.length-1,Math.floor((1-light*.62)*ramp.length))],px+xx,py+yy,id===8?ink:accent,opacity,f);}
    glyph(id===0?'o':id.toString(),px,py,id===0?ink:accent,opacity,Math.max(8,Math.min(rad*1.25,22)));
   };
   for(const b of matchNow.balls)if(!b.down)ball(b.id,b.x,b.y,b.id===8?(sourceImage.current?clamp(zoom/.36,0,1):1):reveal);
   if(sourceImage.current&&zoom<.36){const a=1-clamp(zoom/.36,0,1),src=sourceImage.current;ctx.globalAlpha=a;const sw=src.rect.width*scale/startScale,sh=src.rect.height*scale/startScale;ctx.drawImage(src.canvas,tx(eight.x)-sw/2,ty(eight.y)-sh*.49,sw,sh);}
   if(elapsed===1&&!out){
    const cball=matchNow.balls[0],a=aim.current;
    if(matchNow.phase==='aim'){
     const dx=Math.cos(a.angle),dy=Math.sin(a.angle);let end=0;
     for(let d=R*2;d<Math.hypot(W,H);d+=5){const ax=cball.x+dx*d,ay=cball.y+dy*d;if(ax<R||ax>W-R||ay<R||ay>H-R||matchNow.balls.some(b=>b.id!==0&&!b.down&&Math.hypot(b.x-ax,b.y-ay)<R*2)){end=d;break;}if(d%10<5)glyph('.',tx(ax),ty(ay),accent,.55);}
     if(end)glyph('+',tx(cball.x+dx*end),ty(cball.y+dy*end),accent,.9);
     for(let d=R*2+a.power*35;d<R*2+a.power*35+180;d+=10)glyph(d<70?'=':'-',tx(cball.x-dx*d),ty(cball.y-dy*d),ink,.9);
    }
    if(matchNow.phase==='place')ball(0,a.x,a.y,canPlace(matchNow,a.x,a.y)?.75:.28);
    if(matchNow.called>=0){const [px,py]=pockets[matchNow.called];glyph('[+]',tx(px),ty(py),accent,1,Math.max(10,font));}
   }
   ctx.globalAlpha=1;
  }
  raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf);
 },[source]);
 const coords=(e:{clientX:number;clientY:number})=>{const r=canvas.current!.getBoundingClientRect(),g=frameGeometry.current;return {x:(e.clientX-r.left-g.x)/g.scale,y:(e.clientY-r.top-g.y)/g.scale};};
 const point=(x:number,y:number)=>{const m=match.current;aim.current.x=x;aim.current.y=y;if(m.phase==='aim'){const c=m.balls[0];aim.current.angle=Math.atan2(y-c.y,x-c.x);}};
 const fire=()=>{if(cpu.current&&match.current.player===1)return;if(shoot(match.current,aim.current.angle,aim.current.power))update();};
 const adjust=(p:number)=>{aim.current.power=clamp(p,.04,1);setPower(aim.current.power);};
 const choose=(i:number)=>{match.current.called=i;update();};
 const reset=()=>{cpuAt.current=0;match.current=rack();aim.current.angle=0;adjust(.72);update();};
 const message:Record<string,[string,string]>={break:['Break the rack','開球'],rolling:['Balls in motion','球正在移動'],aim:['Aim and shoot','瞄準並擊球'],continue:['Legal pot · same turn','合法進球，繼續擊球'],turn:['Pass to opponent','換對手'],foul:['Foul · ball in hand','犯規，對手自由球'],win:['Eight ball pocketed · game over','八號球入袋，比賽結束'],'early-eight':['Illegal eight · game over','八號球犯規，比賽結束']};
 return <div className="secret-scene" role="dialog" aria-modal="true" aria-label={t('ASCII billiards','ASCII 撞球')} data-closing={closing}>
  <header className="scene-bar"><span>~ $ billiards --8ball</span><button autoFocus onClick={close}>[esc] {t('return','返回')}</button></header>
  <div className="pool-score" aria-live="polite"><span>{m.player===0?'>':' '} P1 {m.groups[0]??'open'} · {remaining(m,0)}</span><span>{m.player===1?'>':' '} {solo?'CPU':'P2'} {m.groups[1]??'open'} · {remaining(m,1)}</span><span>{m.winner!==null?(solo&&m.winner===1?'CPU':'P'+(m.winner+1))+' '+t('wins','獲勝'):message[m.message]?.[zh?1:0]}</span></div>
  <canvas className="pool-table" ref={canvas} tabIndex={0} aria-label={t('Pool table: arrows aim, space shoots, enter places cue','球桌：方向鍵瞄準，空白鍵擊球，Enter 放置母球')}
   onPointerMove={e=>{if(solo&&m.player===1)return;const p=coords(e);if(drag.current&&m.phase==='aim'){const d=drag.current;aim.current.angle=d.angle;adjust(Math.hypot(p.x-d.x,p.y-d.y)/210);}else point(p.x,p.y);}}
   onPointerDown={e=>{if(e.button!==0||solo&&m.player===1)return;const p=coords(e);if(m.phase==='place'){if(place(m,p.x,p.y))update();return;}if(m.phase!=='aim')return;
    if(!m.breaking&&remaining(m)===0){const i=pockets.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<45);if(i>=0){choose(i);return;}}
    point(p.x,p.y);drag.current={...p,angle:aim.current.angle};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerUp={e=>{if(!drag.current)return;const p=coords(e),d=drag.current;drag.current=null;if(Math.hypot(p.x-d.x,p.y-d.y)>8)fire();}}
   onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
   onKeyDown={e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))e.preventDefault();if(solo&&m.player===1)return;const a=aim.current;if(m.phase==='place'){if(e.key==='ArrowLeft')a.x-=10;if(e.key==='ArrowRight')a.x+=10;if(e.key==='ArrowUp')a.y-=10;if(e.key==='ArrowDown')a.y+=10;a.x=clamp(a.x,R,W-R);a.y=clamp(a.y,R,H-R);if(e.key==='Enter'&&place(m,a.x,a.y))update();return;}if(m.phase!=='aim')return;if(e.key==='ArrowLeft')a.angle-=.025;if(e.key==='ArrowRight')a.angle+=.025;if(e.key==='ArrowUp')adjust(a.power+.025);if(e.key==='ArrowDown')adjust(a.power-.025);if(e.key===' ')fire();}}/>
  <div className="scene-controls"><label>{t('opponent','對手')} <select value={solo?'cpu':'local'} onChange={e=>{setSolo(e.target.value==='cpu');reset();}}><option value="cpu">CPU</option><option value="local">{t('local P2','本機雙人')}</option></select></label><label>{t('power','力道')} <input disabled={solo&&m.player===1} type="range" min=".04" max="1" step=".01" value={power} onChange={e=>adjust(Number(e.target.value))}/> {Math.round(power*100)}%</label><button disabled={m.phase!=='aim'||solo&&m.player===1} onClick={fire}>[{t('shoot','擊球')}]</button><button onClick={reset}>[{t('rack again','重新排球')}]</button>
  {!m.breaking&&remaining(m)===0&&m.phase==='aim'&&!(solo&&m.player===1)&&<label>{t('call pocket','指定球袋')} <select value={m.called} onChange={e=>choose(Number(e.target.value))}><option value={-1}>--</option>{pockets.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>}</div>
  <p className="scene-note">{t('Solo vs CPU or local two-player · aim, drag back and release or use shoot. Open table after break; legal pot retains turn; fouls give ball in hand; call the eight pocket.','單人對電腦或本機雙人輪流 · 瞄準、拉動後放開，或按擊球。開球後為開放球局；合法進球續打；犯規自由球；八號球須指定球袋。')}</p>
 </div>;
}
