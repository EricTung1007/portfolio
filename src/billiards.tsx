import {useEffect,useRef,useState} from 'react';
import {W,H,R,POCKET,pockets,rack,shoot,step,place,canPlace,remaining,computerShot,computerPlacement,type Match} from './billiards-engine.js';
import {tableLayout,projected,toScreen,toTable,aimAt,type Camera} from './billiards-camera.js';
type Lang='en'|'zh';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const ease=(x:number)=>1-Math.pow(1-clamp(x,0,1),4);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function Billiards({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),match=useRef<Match>(rack()),aim=useRef({angle:0,power:.72,x:220,y:250}),drag=useRef<{x:number;y:number;angle:number;id:number;touch:boolean}|null>(null);
 const [,setVersion]=useState(0),[power,setPower]=useState(.72),[closing,setClosing]=useState(false),[solo,setSolo]=useState(true),[ready,setReady]=useState(false),[touchUI,setTouchUI]=useState(()=>(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<=1024));
 const readyRef=useRef(false);
 useEffect(()=>{const media=matchMedia('(pointer: coarse)');const sync=()=>setTouchUI(media.matches||navigator.maxTouchPoints>0&&innerWidth<=1024);media.addEventListener('change',sync);window.addEventListener('resize',sync);return()=>{media.removeEventListener('change',sync);window.removeEventListener('resize',sync);};},[]);
 const cpu=useRef(true),cpuAt=useRef(0);cpu.current=solo;
 const closeRef=useRef(false),callback=useRef(onClose);callback.current=onClose;
 const sourceImage=useRef<{canvas:HTMLCanvasElement;rect:DOMRect}|null>(null);
 const frameGeometry=useRef<Camera>({scale:1,x:0,y:0,vertical:false});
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
   const vw=window.visualViewport?.width??innerWidth,vh=window.visualViewport?.height??innerHeight;
   const portrait=matchMedia('(orientation: portrait)').matches||vh>vw;
   const layout=tableLayout(w,h,portrait),s=layout.scale,eight=match.current.balls.find(b=>b.id===8)!,anchor=projected(eight.x,eight.y,layout.vertical);
   if(frameGeometry.current.vertical!==layout.vertical)drag.current=null;
   const src=sourceImage.current?.rect,initialRadius=src?(Number(source?.dataset.ballDiameter)/2||Math.min(src.width*.345,src.height*.44)):Math.min(w,h)*.22;
   const startScale=Math.max(s,initialRadius/R),scale=mix(startScale,s,p);
   const startX=src?src.left+src.width/2-r.left:w/2,startY=src?src.top+src.height*.49-r.top:h/2;
   const x=mix(startX-anchor.x*scale,layout.x,p),y=mix(startY-anchor.y*scale,layout.y,p);
   frameGeometry.current={scale,x,y,vertical:layout.vertical};
   const interactive=elapsed===1&&!out;
   if(readyRef.current!==interactive){readyRef.current=interactive;setReady(interactive);}
   c.dataset.orientation=layout.vertical?'portrait':'landscape';c.dataset.tableScale=scale.toFixed(4);c.dataset.tableX=x.toFixed(3);c.dataset.tableY=y.toFixed(3);c.dataset.ballDiameter=(2*R*scale).toFixed(2);c.dataset.ready=String(interactive);
   const matchNow=match.current;
   c.dataset.phase=matchNow.phase;c.dataset.shots=String(matchNow.shots);c.dataset.aimAngle=String(aim.current.angle);c.dataset.cue=matchNow.balls[0].x+','+matchNow.balls[0].y;
   if(cpu.current&&matchNow.player===1&&elapsed===1&&!out&&!document.hidden&&(matchNow.phase==='aim'||matchNow.phase==='place')){
    if(!cpuAt.current)cpuAt.current=now;
    if(now-cpuAt.current>650){cpuAt.current=now;if(matchNow.phase==='place'){const pos=computerPlacement(matchNow);if(pos)place(matchNow,pos.x,pos.y);}else{const plan=computerShot(matchNow);if(plan){matchNow.called=plan.called;aim.current.angle=plan.angle;aim.current.power=plan.power;setPower(plan.power);shoot(matchNow,plan.angle,plan.power);}}}
   }else cpuAt.current=0;
   if(!document.hidden&&elapsed===1&&!out){acc+=Math.min(.05,last?(now-last)/1000:0);while(acc>=1/240){step(matchNow,1/240);acc-=1/240;}}else acc=0;last=now;
   const sig=matchNow.phase+matchNow.player+matchNow.message+matchNow.balls.filter(b=>b.down).map(b=>b.id).join(',');if(sig!==prev){prev=sig;setVersion(v=>v+1);}
   const font=Math.max(7,Math.min(16,scale*8)),cw=font*.61,ch=font*1.06;
   const screen=(bx:number,by:number)=>toScreen(frameGeometry.current,bx,by);
   const glyph=(g:string,px:number,py:number,col=ink,alpha=1,size=font)=>{ctx!.font='600 '+size+'px "Geist Mono",monospace';ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillStyle=col;ctx!.globalAlpha=alpha;ctx!.fillText(g,px,py);};
   const mark=(g:string,bx:number,by:number,col=ink,alpha=1,size=font)=>{const pt=screen(bx,by);glyph(g,pt.x,pt.y,col,alpha,size);};
   const reveal=clamp((zoom-.07)/.70,0,1);
   if(reveal>0){
    for(let u=0;u<=W;u+=(layout.vertical?ch:cw)/scale){mark(layout.vertical?'|':'=',u,-R,line,reveal);mark(layout.vertical?'|':'=',u,H+R,line,reveal);}
    for(let v=0;v<=H;v+=(layout.vertical?cw:ch)/scale){mark(layout.vertical?'=':'|',-R,v,line,reveal);mark(layout.vertical?'=':'|',W+R,v,line,reveal);}
    for(const [px,py] of pockets){const rr=POCKET*scale,pt=screen(px,py);for(let dy=-rr;dy<=rr;dy+=ch)for(let dx=-rr;dx<=rr;dx+=cw)if(Math.hypot(dx,dy)<rr)glyph(Math.hypot(dx,dy)<rr*.65?'#':':',pt.x+dx,pt.y+dy,accent,reveal);}
    for(let u=1;u<8;u++){mark('+',u*W/8,-25,accent,reveal*.8);mark('+',u*W/8,H+25,accent,reveal*.8);}
    for(let v=1;v<4;v++){mark('+',-25,v*H/4,accent,reveal*.8);mark('+',W+25,v*H/4,accent,reveal*.8);}
   }
   const ball=(id:number,bx:number,by:number,opacity:number)=>{
    const rad=R*scale,pt=screen(bx,by),px=pt.x,py=pt.y;if(px+rad<0||py+rad<0||px-rad>w||py-rad>h)return;
    const f=Math.max(4,Math.min(rad*.45,18)),dx=f*.61,dy=f;
    if(rad>=10)for(let yy=-rad;yy<=rad;yy+=dy)for(let xx=-rad;xx<=rad;xx+=dx){const q=(xx*xx+yy*yy)/(rad*rad);if(q>1)continue;const z=Math.sqrt(1-q),light=clamp(.5+z*.4-xx/rad*.2-yy/rad*.25,0,1);const stripe=id>8&&Math.abs(yy)>rad*.48;const ramp=id===0||stripe?' .:-=':'.:-=+*#@';glyph(ramp[Math.min(ramp.length-1,Math.floor((1-light*.62)*ramp.length))],px+xx,py+yy,id===8?ink:accent,opacity,f);}
    if(rad<10){
     // A compact ASCII token stays readable at phone scale without enlarging collision geometry.
     const fg=id===0||id===8?ink:accent,number=id===0?'o':String(id),size=Math.max(7,Math.min(12,rad*1.48));
     if(rad>4){glyph(id>8?'=':'.',px,py-rad*.83,fg,opacity*.75,Math.max(4,rad*.75));glyph(id>8?'=':'.',px,py+rad*.83,fg,opacity*.75,Math.max(4,rad*.75));}
     glyph(number,px,py,fg,opacity,size);
    }else glyph(id===0?'o':id.toString(),px,py,id===0?ink:accent,opacity,Math.max(8,Math.min(rad*1.25,22)));
   };
   for(const b of matchNow.balls)if(!b.down)ball(b.id,b.x,b.y,b.id===8?(sourceImage.current?clamp(zoom/.36,0,1):1):reveal);
   if(sourceImage.current&&zoom<.36){const a=1-clamp(zoom/.36,0,1),src=sourceImage.current;ctx.globalAlpha=a;const sw=src.rect.width*scale/startScale,sh=src.rect.height*scale/startScale;const pt=screen(eight.x,eight.y);ctx.drawImage(src.canvas,pt.x-sw/2,pt.y-sh*.49,sw,sh);}
   if(elapsed===1&&!out){
    const cball=matchNow.balls[0],a=aim.current;
    if(matchNow.phase==='aim'){
     const dx=Math.cos(a.angle),dy=Math.sin(a.angle);let end=0;
     for(let d=R*2;d<Math.hypot(W,H);d+=5){const ax=cball.x+dx*d,ay=cball.y+dy*d;if(ax<R||ax>W-R||ay<R||ay>H-R||matchNow.balls.some(b=>b.id!==0&&!b.down&&Math.hypot(b.x-ax,b.y-ay)<R*2)){end=d;break;}if(d%10<5)mark('.',ax,ay,accent,.65);}
     if(end)mark('+',cball.x+dx*end,cball.y+dy*end,accent,.9);
     for(let d=R*2+a.power*35;d<R*2+a.power*35+180;d+=10)mark(layout.vertical?'|':d<70?'=':'-',cball.x-dx*d,cball.y-dy*d,ink,.9);
    }
    if(matchNow.phase==='place')ball(0,a.x,a.y,canPlace(matchNow,a.x,a.y)?.75:.28);
    if(matchNow.called>=0){const [px,py]=pockets[matchNow.called];mark('[+]',px,py,accent,1,Math.max(10,font));}
   }
   ctx.globalAlpha=1;
  }
  raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf);
 },[source]);
 const coords=(e:{clientX:number;clientY:number})=>{const r=canvas.current!.getBoundingClientRect(),g=frameGeometry.current;return toTable(g,e.clientX-r.left,e.clientY-r.top);};
 const point=(x:number,y:number)=>{const m=match.current;const wasValid=canPlace(m,aim.current.x,aim.current.y);aim.current.x=x;aim.current.y=y;if(m.phase==='place'&&wasValid!==canPlace(m,x,y))update();if(m.phase==='aim'){const c=m.balls[0];aim.current.angle=aimAt(c.x,c.y,x,y,aim.current.angle,frameGeometry.current.scale);}};
 const fire=()=>{if(!readyRef.current||closeRef.current||cpu.current&&match.current.player===1)return;if(shoot(match.current,aim.current.angle,aim.current.power))update();};
 const adjust=(p:number)=>{aim.current.power=clamp(p,.04,1);setPower(aim.current.power);};
 const choose=(i:number)=>{if(!readyRef.current||cpu.current&&match.current.player===1)return;match.current.called=i;update();};
 const reset=()=>{if(!readyRef.current)return;drag.current=null;cpuAt.current=0;match.current=rack();aim.current.angle=0;adjust(.72);update();};
 const canAim=ready&&!closing&&m.phase==='aim'&&!(solo&&m.player===1);
 const nudge=(dir:number)=>{if(canAim){aim.current.angle+=dir*Math.PI/360;update();}};
 const canShoot=canAim&&(m.breaking||remaining(m)>0||m.called>=0);
 const validPlacement=canPlace(m,aim.current.x,aim.current.y);
 const message:Record<string,[string,string]>={break:['Break the rack','開球'],rolling:['Balls in motion','球正在移動'],aim:['Aim and shoot','瞄準並擊球'],continue:['Legal pot · same turn','合法進球，繼續擊球'],turn:['Pass to opponent','換對手'],foul:['Foul · ball in hand','犯規，對手自由球'],win:['Eight ball pocketed · game over','八號球入袋，比賽結束'],'early-eight':['Illegal eight · game over','八號球犯規，比賽結束']};
 return <div className="secret-scene billiards-scene" data-touch={touchUI} role="dialog" aria-modal="true" aria-label={t('ASCII billiards','ASCII 撞球')} data-closing={closing}>
  <header className="scene-bar"><span>~ $ billiards --8ball</span><button autoFocus onClick={close}>[esc] {t('return','返回')}</button></header>
  <div className="pool-score" aria-live="polite"><span>{m.player===0?'>':' '} P1 {m.groups[0]??'open'} · {remaining(m,0)}</span><span>{m.player===1?'>':' '} {solo?'CPU':'P2'} {m.groups[1]??'open'} · {remaining(m,1)}</span><span>{m.winner!==null?(solo&&m.winner===1?'CPU':'P'+(m.winner+1))+' '+t('wins','獲勝'):message[m.message]?.[zh?1:0]}</span></div>
  <canvas className="pool-table" ref={canvas} tabIndex={0} aria-label={t('Pool table: arrows aim, space shoots, enter places cue','球桌：方向鍵瞄準，空白鍵擊球，Enter 放置母球')}
   onPointerMove={e=>{if(!readyRef.current||solo&&m.player===1)return;const d=drag.current;if(d&&d.id!==e.pointerId)return;if(e.pointerType!=='mouse'&&!d)return;const p=coords(e);if(d&&m.phase==='aim'&&!d.touch){aim.current.angle=d.angle;adjust(Math.hypot(p.x-d.x,p.y-d.y)/210);}else if(m.phase==='aim'||m.phase==='place')point(p.x,p.y);}}
   onPointerDown={e=>{if(!readyRef.current||!e.isPrimary||e.button!==0||solo&&m.player===1)return;const p=coords(e),touch=e.pointerType!=='mouse';if(m.phase==='place'){if(touch){point(p.x,p.y);drag.current={...p,angle:aim.current.angle,id:e.pointerId,touch};e.currentTarget.setPointerCapture(e.pointerId);}else if(place(m,p.x,p.y))update();return;}if(m.phase!=='aim')return;
    if(!m.breaking&&remaining(m)===0){const i=pockets.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<Math.max(45,touch?23/frameGeometry.current.scale:0));if(i>=0){choose(i);return;}}
    point(p.x,p.y);drag.current={...p,angle:aim.current.angle,id:e.pointerId,touch};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerUp={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;const p=coords(e);if(d.touch){point(p.x,p.y);update();return;}if(Math.hypot(p.x-d.x,p.y-d.y)>8)fire();}}
   onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}}
   onKeyDown={e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))e.preventDefault();if(!readyRef.current||solo&&m.player===1)return;const a=aim.current;if(m.phase==='place'){const v=frameGeometry.current.vertical;if(e.key==='ArrowLeft'){if(v)a.y-=10;else a.x-=10;}if(e.key==='ArrowRight'){if(v)a.y+=10;else a.x+=10;}if(e.key==='ArrowUp'){if(v)a.x+=10;else a.y-=10;}if(e.key==='ArrowDown'){if(v)a.x-=10;else a.y+=10;}a.x=clamp(a.x,R,W-R);a.y=clamp(a.y,R,H-R);if(e.key==='Enter')place(m,a.x,a.y);update();return;}if(m.phase!=='aim')return;if(e.key==='ArrowLeft')a.angle-=.025;if(e.key==='ArrowRight')a.angle+=.025;if(e.key==='ArrowUp')adjust(a.power+.025);if(e.key==='ArrowDown')adjust(a.power-.025);if(e.key===' ')fire();}}/>
  <div className="scene-controls pool-controls"><label className="pool-opponent">{t('opponent','對手')} <select disabled={!ready} value={solo?'cpu':'local'} onChange={e=>{setSolo(e.target.value==='cpu');reset();}}><option value="cpu">CPU</option><option value="local">{t('local P2','本機雙人')}</option></select></label><label className="pool-power">{t('power','力道')} <input aria-label={t('Shot power','擊球力道')} disabled={!canAim} type="range" min=".04" max="1" step=".01" value={power} onChange={e=>adjust(Number(e.target.value))}/> {Math.round(power*100)}%</label><div className="pool-fine-aim" aria-label={t('Fine aim','微調瞄準')}><button type="button" aria-label={t('Aim counterclockwise','逆時針微調')} disabled={!canAim} onClick={()=>nudge(-1)}>[-]</button><span>{t('aim','瞄準')} · 0.5°</span><button type="button" aria-label={t('Aim clockwise','順時針微調')} disabled={!canAim} onClick={()=>nudge(1)}>[+]</button></div><button className="pool-shoot" disabled={m.phase==='place'?(!ready||closing||solo&&m.player===1||!validPlacement):!canShoot} onClick={()=>{if(match.current.phase==='place'){if(place(match.current,aim.current.x,aim.current.y))update();}else fire();}}>[{m.phase==='place'?t('place cue','放置母球'):t('shoot','擊球')}]</button><button className="pool-rack" disabled={!ready} onClick={reset}>[{t('rack again','重新排球')}]</button>
  {!m.breaking&&remaining(m)===0&&m.phase==='aim'&&!(solo&&m.player===1)&&<label className="pool-pocket">{t('call pocket','指定球袋')} <select value={m.called} onChange={e=>choose(Number(e.target.value))}><option value={-1}>--</option>{pockets.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>}</div>
  <p className="scene-note pool-desktop-note">{t('Solo vs CPU or local two-player · aim, drag back and release or use shoot. Open table after break; legal pot retains turn; fouls give ball in hand; call the eight pocket.','單人對電腦或本機雙人輪流 · 瞄準、拉動後放開，或按擊球。開球後為開放球局；合法進球續打；犯規自由球；八號球須指定球袋。')}</p>
  <p className="scene-note pool-touch-note">{m.phase==='place'?(validPlacement?t('Confirm the cue ball position.','確認母球位置。'):t('Choose a clear position for the cue ball.','選擇沒有障礙物的母球位置。')):t('Tap or drag to aim. Set power, then shoot.','觸碰或拖曳瞄準，調整力道後擊球。')}</p>
 </div>;
}
