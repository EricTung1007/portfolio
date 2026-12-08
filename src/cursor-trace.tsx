import {useEffect,useRef} from 'react';
import {moveTrace,type TraceMotion} from './trace-motion.js';
import {protectedRects} from './trace-protection.js';
import {setBallTrail,type TrailGlyph} from './ball-composite.js';
import {activeTrail} from './season-state.js';
import {CELL_X,CELL_Y,RADIUS_X,RADIUS_Y,MAX_CELLS,GLYPHS,LIFETIME,brushStrength,agedStrength,glyphStyle,brushScale,smoothSpeed,trailCellOccupied} from './trace-field.js';
/**
 * Fixed glyph lattice; atlas rendering adapted from MIT ascii-cursor-trail
 * (Tausif Hasan). See public/licenses/ascii-cursor-trail.txt.
 * Brush and glyph transition reconstructed from the supplied Codex screenshot,
 * not a random particle spray.
 */
type Cell=TraceMotion&{strength:number;birth:number;physical:boolean};
export function CursorTrace({enabled}:{enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const mounted=ref.current;if(!mounted||!enabled)return;const canvas:HTMLCanvasElement=mounted;
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const context=canvas.getContext('2d');if(!context)return;const ctx:CanvasRenderingContext2D=context;
  const atlas=document.createElement('canvas'),a=atlas.getContext('2d');if(!a)return;
  const cells=new Map<string,Cell>();let frame=0,last:{x:number;y:number;t:number;speed:number;scale:number}|null=null,tileX=CELL_X,tileY=CELL_Y,dpr=1,disposed=false;
  let glyphs:readonly string[]=activeTrail()??GLYPHS;
  let maskDirty=true,protectedLines:DOMRect[]=[],lastFrame=0,oldCamera=0,world:HTMLElement|null=null;
  let cellX=CELL_X,cellY=CELL_Y,originX=0,originY=0,gridSize=14,gridKey='',traceColor='#292929',lastBall:HTMLCanvasElement|null=null;
  const clearBall=()=>{if(lastBall){setBallTrail(lastBall,[]);lastBall=null;}};
  const syncWorld=()=>{const next=document.querySelector<HTMLElement>('.gravity-world');if(next!==world){const camera=Number(next?.dataset.camera??0);for(const c of cells.values()){if(c.physical){c.y-=oldCamera;}if(next){c.y+=camera;c.physical=true;}else{c.physical=false;c.vx=0;c.vy=0;}}world=next;oldCamera=camera;maskDirty=true;}return world;};
  const invalidate=()=>{maskDirty=true;};
  const clear=()=>{cancelAnimationFrame(frame);frame=0;cells.clear();clearBall();last=null;lastFrame=0;ctx.clearRect(0,0,innerWidth,innerHeight);canvas.dataset.cells='0';canvas.dataset.rings='0';canvas.dataset.brushWidth='0';canvas.dataset.mergedCells='0';};
  const resize=()=>{invalidate();clear();dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
   gridKey='';syncGrid();
  };
  // Read the real projected sphere lattice, including fractional pixel spacing.
  // The center of every trail glyph coincides with a sphere grid intersection.
  function syncGrid(){
   const ball=document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas'),g=ball?.dataset;
   const x=Number(g?.gridWidth),y=Number(g?.gridHeight),size=Number(g?.gridSize),ox=Number(g?.gridOriginX),oy=Number(g?.gridOriginY);
   if(!(x>0&&y>0&&size>0&&Number.isFinite(ox+oy)))return;
   const mod=(n:number,d:number)=>((n%d)+d)%d;
   const left=mod(ox-x/2,x),top=mod(oy-y/2,y);
   const key=[x,y,size,left,top,dpr].map(v=>v.toFixed(4)).join('|')+'|'+glyphs.join('');
   const color=getComputedStyle(document.documentElement).getPropertyValue('--trace-ink').trim()||'#292929';
   const geometryChanged=key!==gridKey;
   if(!geometryChanged&&color===traceColor)return;
   if(geometryChanged&&gridKey&&!world){
    const old=[...cells.values()];cells.clear();
    for(const c of old){const i=Math.round((c.x+cellX/2-left-x/2)/x),j=Math.round((c.y+cellY/2-top-y/2)/y),k=i+','+j;
     const next={...c,x:left+i*x,y:top+j*y},previous=cells.get(k);if(!previous||previous.birth<next.birth)cells.set(k,next);}
   }
   gridKey=key;cellX=x;cellY=y;gridSize=size;originX=left;originY=top;
   tileX=Math.max(1,Math.ceil(cellX*dpr));tileY=Math.max(1,Math.ceil(cellY*dpr));atlas.width=tileX*glyphs.length;atlas.height=tileY;
   a!.font='600 '+(gridSize*dpr)+'px "Geist Mono", "SFMono-Regular", Consolas, monospace';a!.textAlign='center';a!.textBaseline='middle';traceColor=color;a!.fillStyle=traceColor;canvas.dataset.traceColor=traceColor;
   glyphs.forEach((glyph,i)=>a!.fillText(glyph,i*tileX+tileX/2,tileY/2,cellX*dpr*1.02));
   canvas.dataset.gridSize=String(gridSize);canvas.dataset.gridWidth=String(cellX);canvas.dataset.gridHeight=String(cellY);canvas.dataset.gridOriginX=String(originX+cellX/2);canvas.dataset.gridOriginY=String(originY+cellY/2);
  }
  function draw(now:number){
   if(document.documentElement.dataset.secretScene==='billiards'){clear();return;}
   frame=0;syncGrid();ctx.clearRect(0,0,innerWidth,innerHeight);let rings=0,displacement=0,velocity=0;
   const active=syncWorld(),camera=Number(active?.dataset.camera??0),gx=Number(active?.dataset.gravityX??0),gy=Number(active?.dataset.gravityY??0),floor=Number(active?.dataset.floor??innerHeight)-cellY,ceiling=Number(active?.dataset.ceiling??0),dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;oldCamera=camera;
   const scene=!!document.documentElement.dataset.secretScene||!!document.documentElement.dataset.ballSummon;
   const ball=!active&&!scene?document.querySelector<HTMLCanvasElement>('.persistent-ball .ball-canvas'):null;
   const box=ball?.getBoundingClientRect(),merged:TrailGlyph[]=[];
   if(maskDirty||active||scene){protectedLines=protectedRects(false);maskDirty=false;}
   for(const [key,c] of cells){
    const age=now-c.birth,style=glyphStyle(agedStrength(c.strength,age));
    if(!style||age>=LIFETIME){cells.delete(key);continue;}
    if(active){const y=c.y;moveTrace(c,dt,gx,gy,Math.max(0,innerWidth-cellX),floor,ceiling);displacement+=Math.abs(c.y-y);velocity+=c.vy;}
    if(style.glyph===0)rings++;
    const y=c.y-camera;
    // Draw cells in the shared canvas only when they actually intersect the
    // sphere raster. No trail pixel may also appear in the outside layer.
    if(box&&ball&&c.x>=box.left-.001&&y>=box.top-.001&&c.x+cellX<=box.right+.001&&y+cellY<=box.bottom+.001){
     if(!protectedLines.some(r=>c.x<r.right+4&&c.x+cellX>r.left-4&&y<r.bottom+3&&y+cellY>r.top-3))merged.push({x:c.x-box.left,y:y-box.top,width:cellX,height:cellY,glyph:glyphs[style.glyph],alpha:style.alpha,color:traceColor,fontSize:gridSize});
     continue;
    }
    ctx.globalAlpha=style.alpha;
    ctx.drawImage(atlas,style.glyph*tileX,0,tileX,tileY,c.x+(cellX-tileX/dpr)/2,c.y-camera+(cellY-tileY/dpr)/2,tileX/dpr,tileY/dpr);
   }
   ctx.globalAlpha=1;
   if(lastBall&&lastBall!==ball)clearBall();if(ball){setBallTrail(ball,merged);lastBall=ball;}canvas.dataset.mergedCells=String(merged.length);
   // Erase the whole glyph wherever it could touch rendered text, not only the cursor point.
   ctx.globalCompositeOperation='destination-out';
   for(const r of protectedLines)ctx.fillRect(r.left-4,r.top-3,r.width+8,r.height+6);
   ctx.globalCompositeOperation='source-over';
   canvas.dataset.gravityY=String(gy);canvas.dataset.fall=String(displacement.toFixed(3));canvas.dataset.meanVY=String((velocity/Math.max(1,cells.size)).toFixed(3));canvas.dataset.protectedRects=String(protectedLines.length);canvas.dataset.cells=String(cells.size);canvas.dataset.rings=String(rings);
   if(cells.size)frame=requestAnimationFrame(draw);else lastFrame=0;
  }
  function stamp(px:number,py:number,now:number,scale:number){
   const active=syncWorld(),camera=Number(active?.dataset.camera??0),rx=RADIUS_X*scale,ry=RADIUS_Y*scale;
   const minX=Math.max(-1,Math.floor((px-rx-originX)/cellX)),maxX=Math.min(Math.ceil(innerWidth/cellX),Math.floor((px+rx-originX)/cellX));
   const minY=Math.max(-1,Math.floor((py-ry-originY)/cellY)),maxY=Math.min(Math.ceil(innerHeight/cellY),Math.floor((py+ry-originY)/cellY));
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const strength=brushStrength(originX+(x+.5)*cellX-px,originY+(y+.5)*cellY-py,scale);
    // Ordered nested lattice; the continuous brush supplies the stroke shape.
    if(strength<.10||!trailCellOccupied(x,y,strength))continue;
    const key=active?'g:'+x+','+y+','+Math.floor(now/35):x+','+y,old=cells.get(key);
    if(old&&agedStrength(old.strength,now-old.birth)>strength)continue;
    cells.delete(key);cells.set(key,{x:originX+x*cellX,y:originY+y*cellY+camera,vx:0,vy:0,physical:!!active,strength,birth:now});
    if(cells.size>MAX_CELLS){const first=cells.keys().next().value;if(first!==undefined)cells.delete(first);}
   }
  }
  const moveSample=(e:PointerEvent)=>{
   if(document.documentElement.dataset.secretScene==='billiards'){if(cells.size||lastBall)clear();last=null;return;}
   if(e.pointerType==='touch'||(e.buttons&&!document.documentElement.dataset.gravity)||document.hidden||reduced.matches||!fine.matches){last=null;return;}
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable],.ball-canvas:not(.persistent-ball .ball-canvas)')){last=null;return;}
   syncGrid();if(!gridKey)return;
   const x=e.clientX,y=e.clientY,now=e.timeStamp>0&&Math.abs(e.timeStamp-performance.now())<1000?e.timeStamp:performance.now();
   // A new stroke starts fresh; never bridge a pause or an excluded surface.
   if(!last||now-last.t>150){last={x,y,t:now,speed:0,scale:1};return;}
   const from=last,distance=Math.hypot(x-from.x,y-from.y);
   if(distance<2)return;
   const dt=Math.max(.004,(now-from.t)/1000);
   const instant=distance/dt;
   const speed=smoothSpeed(from.speed,instant,dt);
   const target=brushScale(speed);
   // The leading part of a fast segment should already be narrow, rather
   // than painting a large initial blob before the speed estimate catches up.
   const initial=Math.min(from.scale,brushScale(Math.max(speed,instant*.75)));
   const steps=Math.max(1,Math.min(240,Math.ceil(distance/5)));
   for(let i=0;i<=steps;i++){
    const f=i/steps,scale=initial+(target-initial)*f;
    stamp(from.x+(x-from.x)*f,from.y+(y-from.y)*f,now,scale);
   }
   last={x,y,t:now,speed,scale:target};canvas.dataset.brushWidth=String(Math.round(2*RADIUS_Y*target));
   if(!frame)frame=requestAnimationFrame(draw);
  };
  const move=(e:PointerEvent)=>{const samples=e.getCoalescedEvents?.()??[];if(samples.length){for(const s of samples)moveSample(s);}else moveSample(e);};
  const leave=(e:PointerEvent)=>{if(!e.relatedTarget)last=null;};const visibility=()=>{if(document.hidden)clear();};const change=()=>{refresh();};
  const refresh=()=>{if(fine.matches&&!reduced.matches)resize();else{clear();canvas.width=1;canvas.height=1;}};
  refresh();const layout=new ResizeObserver(invalidate);layout.observe(document.body);
  const mutations=new MutationObserver(invalidate);mutations.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','class','lang','open','data-build-phase','aria-expanded']});
  window.addEventListener('scroll',invalidate,{passive:true,capture:true});
  const theme=new MutationObserver(records=>{if(document.documentElement.dataset.secretScene==='billiards'){clear();return;}if(records.some(r=>r.attributeName==='data-theme')){invalidate();syncGrid();if(cells.size&&!frame)frame=requestAnimationFrame(draw);}if(records.some(r=>r.attributeName!=='data-theme')){invalidate();last=null;syncWorld();}});theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-secret-scene','data-gravity']});void document.fonts.ready.then(()=>{if(!disposed)refresh();});
  const season=()=>{glyphs=activeTrail()??GLYPHS;invalidate();syncGrid();};window.addEventListener('portfolio-season',season);
  window.addEventListener('portfolio-route-frame',invalidate);window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',leave,{passive:true});window.addEventListener('resize',refresh);document.addEventListener('visibilitychange',visibility);fine.addEventListener('change',change);reduced.addEventListener('change',change);
  return()=>{disposed=true;clear();window.removeEventListener('portfolio-season',season);theme.disconnect();layout.disconnect();mutations.disconnect();window.removeEventListener('portfolio-route-frame',invalidate);window.removeEventListener('scroll',invalidate,true);window.removeEventListener('pointermove',move);window.removeEventListener('pointerout',leave);window.removeEventListener('resize',refresh);document.removeEventListener('visibilitychange',visibility);fine.removeEventListener('change',change);reduced.removeEventListener('change',change);};
 },[enabled]);
 return enabled?<canvas className="cursor-trace" ref={ref} aria-hidden="true" data-cells="0" data-rings="0" data-brush-width="0"/>:null;
}
