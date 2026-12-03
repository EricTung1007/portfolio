import {useEffect,useRef} from 'react';
/**
 * Codex-style fixed glyph lattice. Technique reference:
 * https://github.com/f1shlalala/ascii-cursor-trail (Tausif Hasan, MIT).
 * Independent implementation: bounded cells, timestamp decay, theme-aware atlas.
 */
type Cell={x:number;y:number;birth:number;strength:number;glyph:number};
const glyphs=['.','·',':','/','+'];
const GRID=12,MAX_CELLS=1200,LIFE=1050;
export function CursorTrace({enabled}:{enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const mounted=ref.current;if(!mounted||!enabled)return;const canvas:HTMLCanvasElement=mounted;
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!fine.matches||reduced.matches)return;
  const context=canvas.getContext('2d');if(!context)return;const ctx:CanvasRenderingContext2D=context;
  const atlas=document.createElement('canvas'),a=atlas.getContext('2d');if(!a)return;
  const cells=new Map<string,Cell>();let frame=0,last:{x:number;y:number}|null=null,tile=GRID,dpr=1;
  const resize=()=>{dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(dpr,0,0,dpr,0,0);tile=Math.round(GRID*dpr);atlas.width=tile*glyphs.length;atlas.height=tile; a.font=Math.round(tile*.83)+'px "Geist Mono", monospace';a.textAlign='center';a.textBaseline='middle';a.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--trace-ink').trim()||'#527d65';glyphs.forEach((g,i)=>a.fillText(g,i*tile+tile/2,tile*.54));cells.clear();last=null;canvas.dataset.cells='0';};
  const clear=()=>{cancelAnimationFrame(frame);frame=0;cells.clear();last=null;ctx.clearRect(0,0,innerWidth,innerHeight);canvas.dataset.cells='0';};
  function draw(now:number){
   frame=0;ctx.clearRect(0,0,innerWidth,innerHeight);
   for(const [key,c] of cells){const age=now-c.birth;if(age>LIFE){cells.delete(key);continue;}const rise=Math.min(1,age/70),fall=Math.exp(-Math.max(0,age-70)/240);const opacity=rise*fall*c.strength;ctx.globalAlpha=opacity;ctx.drawImage(atlas,c.glyph*tile,0,tile,tile,c.x*GRID,c.y*GRID,GRID,GRID);}
   ctx.globalAlpha=1;canvas.dataset.cells=String(cells.size);if(cells.size)frame=requestAnimationFrame(draw);
  }
  function light(x:number,y:number,strength:number,now:number){
   if(x<0||y<0||x*GRID>=innerWidth||y*GRID>=innerHeight)return;
   const key=x+','+y,old=cells.get(key);cells.delete(key);
   cells.set(key,{x,y,birth:now,strength:Math.max(strength,old?old.strength*Math.exp(-(now-old.birth)/240):0),glyph:old?.glyph??Math.floor(Math.random()*glyphs.length)});
   if(cells.size>MAX_CELLS){const oldest=cells.keys().next().value;if(oldest!==undefined)cells.delete(oldest);}
  }
  const move=(e:PointerEvent)=>{
   if(e.pointerType==='touch'||e.buttons||document.hidden||reduced.matches||!fine.matches){last=null;return;}
   // No trace on the input surface, buttons, links or the draggable ASCII object.
   if(e.target instanceof Element&&e.target.closest('a,button,input,select,textarea,canvas:not(.cursor-trace),[contenteditable]')){last=null;return;}
   const x=Math.floor(e.clientX/GRID),y=Math.floor(e.clientY/GRID),now=performance.now(),from=last??{x,y};
   if(last&&last.x===x&&last.y===y)return;
   const steps=Math.max(1,Math.min(120,Math.max(Math.abs(x-from.x),Math.abs(y-from.y))));
   for(let i=0;i<=steps;i++){const cx=Math.round(from.x+(x-from.x)*i/steps),cy=Math.round(from.y+(y-from.y)*i/steps);light(cx,cy,.52,now);
    for(let n=0;n<3;n++){const dx=Math.floor(Math.random()*5)-2,dy=Math.floor(Math.random()*5)-2;if(dx||dy)light(cx+dx,cy+dy,.10+Math.random()*.17,now);}
   }
   last={x,y};if(!frame)frame=requestAnimationFrame(draw);
  };
  const leave=()=>{last=null;};const visibility=()=>{if(document.hidden)clear();};const change=()=>{if(reduced.matches||!fine.matches)clear();};
  resize();const theme=new MutationObserver(resize);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});void document.fonts.ready.then(()=>{if(canvas.isConnected)resize();});
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',leave,{passive:true});window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);fine.addEventListener('change',change);reduced.addEventListener('change',change);
  return()=>{clear();theme.disconnect();window.removeEventListener('pointermove',move);window.removeEventListener('pointerout',leave);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);fine.removeEventListener('change',change);reduced.removeEventListener('change',change);};
 },[enabled]);
 return enabled?<canvas className="cursor-trace" ref={ref} aria-hidden="true" data-cells="0"/>:null;
}
