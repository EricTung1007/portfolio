import {useEffect,useRef} from 'react';
/**
 * Adapted from the MIT-licensed ascii-cursor-trail by Tausif Hasan
 * https://github.com/f1shlalala/ascii-cursor-trail
 * See public/licenses/ascii-cursor-trail.txt.
 * Match the reference's 13px lattice, scattered neighbours and eased opacity.
 * Time-normalize the reference's 60Hz rise/decay and bound the active cells.
 */
type Cell={x:number;y:number;v:number;target:number;rising:boolean;glyph:number};
const GLYPHS=['.','·',':','/','+'];
const GRID=13,PEAK=.5,DECAY=.94,RISE=.40,CUTOFF=.015,MAX_CELLS=1800;
export function CursorTrace({enabled}:{enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const mounted=ref.current;if(!mounted||!enabled)return;const canvas:HTMLCanvasElement=mounted;
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const context=canvas.getContext('2d');if(!context)return;const ctx:CanvasRenderingContext2D=context;
  const atlas=document.createElement('canvas'),a=atlas.getContext('2d');if(!a)return;
  const cells=new Map<string,Cell>();let frame=0,previous=0,last:{x:number;y:number}|null=null,tile=GRID,dpr=1,disposed=false;
  const clear=()=>{cancelAnimationFrame(frame);frame=0;previous=0;cells.clear();last=null;ctx.clearRect(0,0,innerWidth,innerHeight);canvas.dataset.cells='0';};
  const resize=()=>{clear();dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(dpr,0,0,dpr,0,0);tile=Math.round(GRID*dpr);atlas.width=tile*GLYPHS.length;atlas.height=tile;a.font=Math.round(tile*.82)+'px "Geist Mono", monospace';a.textAlign='center';a.textBaseline='middle';a.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--trace-ink').trim()||'#292929';GLYPHS.forEach((g,i)=>a.fillText(g,i*tile+tile/2,tile*.54));};
  function draw(now:number){
   frame=0;const dt=previous?Math.min(6,Math.max(0,(now-previous)/(1000/60))):1;previous=now;
   ctx.clearRect(0,0,innerWidth,innerHeight);
   for(const [key,c] of cells){
    if(c.rising){c.v+=c.target*RISE*dt;if(c.v>=c.target){c.v=c.target;c.rising=false;}}
    else{c.v*=Math.pow(DECAY,dt);if(c.v<CUTOFF){cells.delete(key);continue;}}
    ctx.globalAlpha=c.v*c.v*(3-2*c.v);
    ctx.drawImage(atlas,c.glyph*tile,0,tile,tile,c.x*GRID,c.y*GRID,GRID,GRID);
   }
   ctx.globalAlpha=1;canvas.dataset.cells=String(cells.size);
   if(cells.size)frame=requestAnimationFrame(draw);else previous=0;
  }
  function light(x:number,y:number,target:number){
   if(x<0||y<0||x*GRID>=innerWidth||y*GRID>=innerHeight)return;
   const key=x+','+y,old=cells.get(key);
   if(old){if(target>old.target||old.v<target*.45){old.target=Math.max(old.target,target);old.rising=true;}return;}
   cells.set(key,{x,y,v:target*.12,target,rising:true,glyph:Math.floor(Math.random()*GLYPHS.length)});
   if(cells.size>MAX_CELLS){const first=cells.keys().next().value;if(first!==undefined)cells.delete(first);}
  }
  const move=(e:PointerEvent)=>{
   if(e.pointerType==='touch'||e.buttons||document.hidden||reduced.matches||!fine.matches){last=null;return;}
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable],.ball-canvas')){last=null;return;}
   const x=Math.floor(e.clientX/GRID),y=Math.floor(e.clientY/GRID),from=last??{x,y};
   if(last&&last.x===x&&last.y===y)return;
   const steps=Math.max(1,Math.min(160,Math.max(Math.abs(x-from.x),Math.abs(y-from.y))));
   for(let i=0;i<=steps;i++){const cx=Math.round(from.x+(x-from.x)*i/steps),cy=Math.round(from.y+(y-from.y)*i/steps);light(cx,cy,PEAK);
    for(let n=0;n<3;n++){const dx=Math.trunc((Math.random()*2-1)*3),dy=Math.trunc((Math.random()*2-1)*3);light(cx+dx,cy+dy,PEAK*(.2+Math.random()*.4));}
   }
   last={x,y};if(!frame)frame=requestAnimationFrame(draw);
  };
  const leave=(e:PointerEvent)=>{if(!e.relatedTarget)last=null;};const visibility=()=>{if(document.hidden)clear();};const change=()=>{if(reduced.matches||!fine.matches)clear();};
  resize();const theme=new MutationObserver(resize);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});void document.fonts.ready.then(()=>{if(!disposed)resize();});
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',leave,{passive:true});window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);fine.addEventListener('change',change);reduced.addEventListener('change',change);
  return()=>{disposed=true;clear();theme.disconnect();window.removeEventListener('pointermove',move);window.removeEventListener('pointerout',leave);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);fine.removeEventListener('change',change);reduced.removeEventListener('change',change);};
 },[enabled]);
 return enabled?<canvas className="cursor-trace" ref={ref} aria-hidden="true" data-cells="0"/>:null;
}
