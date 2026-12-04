// A single displayed canvas. The private backing frame preserves the complete
// ASCII surface for scene captures. Text protection never replaces a CSS image.
type Cut={x:number;y:number;width:number;height:number};
type Frame={raw:HTMLCanvasElement;cuts:Cut[];key:string;painted:boolean;pending:boolean};
const frames=new WeakMap<HTMLCanvasElement,Frame>();
function frame(canvas:HTMLCanvasElement):Frame{
 let f=frames.get(canvas);
 if(!f){f={raw:document.createElement('canvas'),cuts:[],key:'',painted:false,pending:false};frames.set(canvas,f);}
 return f;
}
export function ballBacking(canvas:HTMLCanvasElement,width:number,height:number){
 const f=frame(canvas);
 if(f.raw.width!==width||f.raw.height!==height){f.raw.width=width;f.raw.height=height;f.painted=false;}
 return f.raw;
}
export function unmaskedBall(canvas:HTMLCanvasElement){const f=frames.get(canvas);return f?.painted?f.raw:canvas;}
function suspended(){const d=document.documentElement.dataset;return !!(d.gravity||d.secretScene||d.splitLive);}
function present(canvas:HTMLCanvasElement,f:Frame){
 if(!f.painted||suspended())return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 if(canvas.width!==f.raw.width||canvas.height!==f.raw.height){canvas.width=f.raw.width;canvas.height=f.raw.height;}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.drawImage(f.raw,0,0);ctx.globalCompositeOperation='destination-out';
 ctx.setTransform(canvas.width/r.width,0,0,canvas.height/r.height,0,0);
 if(!document.documentElement.dataset.ballSummon)for(const cut of f.cuts)ctx.fillRect(cut.x,cut.y,cut.width,cut.height);
 ctx.restore();canvas.dataset.composite='synchronous';canvas.dataset.compositeFrame=String((Number(canvas.dataset.compositeFrame)||0)+1);
}
export function publishBallFrame(canvas:HTMLCanvasElement){const f=frame(canvas);f.painted=true;present(canvas,f);}
export function setBallCuts(canvas:HTMLCanvasElement,cuts:Cut[]){
 const f=frame(canvas),key=cuts.map(c=>[c.x,c.y,c.width,c.height].map(n=>Math.round(n*2)/2).join(',')).join(';');
 if(f.key===key)return;f.key=key;f.cuts=cuts;
 // Coalesce geometry updates; keep the previous complete frame until the
 // replacement is synchronously composited. No transient empty mask texture.
 if(!f.pending){f.pending=true;requestAnimationFrame(()=>{f.pending=false;present(canvas,f);});}
}
