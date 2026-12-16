// A single displayed canvas. The private backing frame preserves the complete
// ASCII surface for scene captures. Text protection never replaces a CSS image.
type Cut={x:number;y:number;width:number;height:number};
export type TrailGlyph=Cut&{glyph:string;alpha:number;color:string;fontSize:number};
export type TrailGuard={cx:number;cy:number;cw:number;ch:number;keys:Set<string>};
type Box={x:number;y:number;w:number;h:number};
type Frame={raw:HTMLCanvasElement;box?:Box;cuts:Cut[];veils:Cut[];trail:TrailGlyph[];guard?:TrailGuard;key:string;painted:boolean;pending:boolean};
const frames=new WeakMap<HTMLCanvasElement,Frame>();
function frame(canvas:HTMLCanvasElement):Frame{
 let f=frames.get(canvas);
 if(!f){f={raw:document.createElement('canvas'),cuts:[],veils:[],trail:[],key:'',painted:false,pending:false};frames.set(canvas,f);}
 return f;
}
export function ballBacking(canvas:HTMLCanvasElement,width:number,height:number){
 const f=frame(canvas);
 if(f.raw.width!==width||f.raw.height!==height){f.raw.width=width;f.raw.height=height;f.painted=false;f.box=undefined;}
 return f.raw;
}
export function unmaskedBall(canvas:HTMLCanvasElement){const f=frames.get(canvas);return f?.painted?f.raw:canvas;}
function suspended(){const d=document.documentElement.dataset;return !!(d.gravity||d.secretScene||d.splitLive);}
function present(canvas:HTMLCanvasElement,f:Frame,returning=false){
 if(!f.painted||(!returning&&suspended()))return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 if(canvas.width!==f.raw.width||canvas.height!==f.raw.height){canvas.width=f.raw.width;canvas.height=f.raw.height;}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
 // Only the ball's own box is copied; the rest of the display canvas is empty.
 if(f.box){const k=canvas.width/r.width,bx=Math.max(0,Math.floor(f.box.x*k)),by=Math.max(0,Math.floor(f.box.y*k)),bw=Math.min(canvas.width-bx,Math.ceil(f.box.w*k)+1),bh=Math.min(canvas.height-by,Math.ceil(f.box.h*k)+1);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,canvas.width,canvas.height);if(bw>0&&bh>0)ctx.drawImage(f.raw,bx,by,bw,bh,bx,by,bw,bh);}
 else{ctx.globalCompositeOperation='copy';ctx.drawImage(f.raw,0,0);}
 ctx.globalCompositeOperation='destination-out';
 ctx.setTransform(canvas.width/r.width,0,0,canvas.height/r.height,0,0);
 if(returning||!document.documentElement.dataset.ballSummon||document.documentElement.dataset.poolPending){
  // Each incoming trail cell overwrites one terminal cell, not a second layer
  // of translucent glyphs. The immutable backing still owns the original.
  const g=f.guard,trail=g?f.trail.filter(cell=>!g.keys.has(Math.round((cell.x+cell.width/2-g.cx)/g.cw)+','+Math.round((cell.y+cell.height/2-g.cy)/g.ch))):f.trail;
  for(const cell of trail)ctx.fillRect(cell.x,cell.y,cell.width,cell.height);
  ctx.globalCompositeOperation='source-over';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const cell of trail){ctx.font='600 '+cell.fontSize+'px "Geist Mono", "SFMono-Regular", Consolas, monospace';ctx.fillStyle=cell.color;ctx.globalAlpha=cell.alpha;ctx.fillText(cell.glyph,cell.x+cell.width/2,cell.y+cell.height/2,cell.width*1.02);}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';
  // Reading veil: one union path, one fill, so touching lines never stack into a darker band.
  if(f.veils.length&&!returning){ctx.beginPath();for(const v of f.veils)ctx.rect(v.x,v.y,v.width,v.height);ctx.globalAlpha=VEIL_ALPHA;ctx.fill('nonzero');ctx.globalAlpha=1;}
  for(const cut of f.cuts)ctx.fillRect(cut.x,cut.y,cut.width,cut.height);
 }
 canvas.dataset.trailCells=String(document.documentElement.dataset.ballSummon?0:f.trail.length);
 ctx.restore();canvas.dataset.composite='synchronous';canvas.dataset.compositeFrame=String((Number(canvas.dataset.compositeFrame)||0)+1);
}
export function publishBallFrame(canvas:HTMLCanvasElement,guard?:TrailGuard,box?:Box){const f=frame(canvas);f.guard=guard;f.box=box;f.painted=true;present(canvas,f);}
/** How much of the ball stays behind a line of page copy: the letters are cut out, the space around them is quieted to 30%. */
const VEIL_ALPHA=.7;
export function setBallCuts(canvas:HTMLCanvasElement,cuts:Cut[],veils:Cut[]=[]){
 const f=frame(canvas),round=(c:Cut)=>[c.x,c.y,c.width,c.height].map(n=>Math.round(n*2)/2).join(','),key=cuts.map(round).join(';')+'|'+veils.map(round).join(';');
 if(f.key===key)return;f.key=key;f.cuts=cuts;f.veils=veils;
 // Coalesce geometry updates; keep the previous complete frame until the
 // replacement is synchronously composited. No transient empty mask texture.
 // During a page turn the ball repaints every frame and publishes with these cuts: a second copy of the same frame would only double the work.
 if(!f.pending&&!(f.painted&&document.documentElement.dataset.routeTransition)){f.pending=true;requestAnimationFrame(()=>{f.pending=false;present(canvas,f);});}
}

export function setBallTrail(canvas:HTMLCanvasElement,cells:TrailGlyph[]){
 const f=frame(canvas);if(!cells.length&&!f.trail.length)return;
 f.trail=cells;present(canvas,f);
}

/** Prepare the one mounted display before releasing the zoom overlay. */
export function prepareBallReturn(canvas:HTMLCanvasElement,cuts:Cut[]){const f=frame(canvas);f.trail=[];f.cuts=cuts;f.key='return';present(canvas,f,true);}
