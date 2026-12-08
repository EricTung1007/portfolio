// The favicon is the oracle itself, drawn small.
// It samples the same ball material as the page (ball-material.ts) at the ball's real orientation,
// so scrolling, dragging and the AI motor turn the icon exactly as they turn the ball.
// Pure rendering lives in renderBall. startFavicon only reads state and swaps the link.
import {inverseMatrix,applyMatrix,identity,type Q} from './ball-geometry.js';
import {sampleBallMaterial} from './ball-material.js';
import {readBallState,readDrawnPose} from './ball-state.js';

export type Rgb=[number,number,number];
export type Palette={paper:Rgb;ink:Rgb;accent:Rgb};
export const SIZE=32;
const SUPER=3;
/** The sphere fills this share of the tile. The rest is the ring's room. */
const FILL=.94;
const RAMP=' .,:;-=+*#%@';
const mix=(a:Rgb,b:Rgb,t:number):Rgb=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

export function parseColor(value:string):Rgb|null{
 const v=value.trim(),hex=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
 if(hex){const h=hex[1].length===3?hex[1].replace(/./g,'$&$&'):hex[1];return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
 const rgb=/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);
 return rgb?[+rgb[1],+rgb[2],+rgb[3]]:null;
}

/** Render the ball as RGBA bytes, size x size, transparent outside the sphere.
 * progress (0..1) turns the rim into a load ring: bright to that share, dim after it. */
export function renderBall(q:Q,palette:Palette,opts:{size?:number;lightShift?:number;progress?:number|null}={}):Uint8ClampedArray{
 const size=opts.size??SIZE,lightShift=opts.lightShift??0,progress=opts.progress??null;
 const out=new Uint8ClampedArray(size*size*4),inv=inverseMatrix(q),o=[0,0,0];
 const rim=1.5/(size/2*FILL);
 for(let py=0;py<size;py++)for(let px=0;px<size;px++){
  let r=0,g=0,b=0,a=0;
  for(let j=0;j<SUPER;j++)for(let i=0;i<SUPER;i++){
   const sx=((px+(i+.5)/SUPER)/size-.5)*2/FILL,sy=((py+(j+.5)/SUPER)/size-.5)*2/FILL,rr=sx*sx+sy*sy;
   if(rr>1)continue;
   const z=Math.sqrt(1-rr);applyMatrix(inv,sx,sy,z,o);
   const m=sampleBallMaterial(sx,sy,z,o[0],o[1],o[2],lightShift);
   let c:Rgb;
   if(Math.sqrt(rr)>1-rim){
    // The ring. With a load in progress, only the finished arc is bright; the arc starts at the top and runs clockwise.
    let level=.9;
    if(progress!==null){const angle=(Math.atan2(sx,-sy)+Math.PI*2)%(Math.PI*2);level=angle<=Math.max(0,Math.min(1,progress))*Math.PI*2?1:.28;}
    c=mix(palette.paper,palette.accent,level);
   }else if(m.windowFace&&!m.rim){
    // The answer window on the back: a tinted pane, with the triangle in the accent.
    c=m.triangle?palette.accent:mix(palette.paper,palette.accent,.22);
   }else{
    const d=Math.max(0,RAMP.indexOf(m.glyph))/(RAMP.length-1);
    // At 16 px the page's soft ramp is too grey. Stretch it so the body is solid and the highlight and the face stay clear.
    c=mix(palette.paper,palette.ink,m.number?1:Math.max(0,Math.min(1,(d-.22)*1.55)));
   }
   r+=c[0];g+=c[1];b+=c[2];a++;
  }
  const k=(py*size+px)*4;
  if(a){out[k]=r/a;out[k+1]=g/a;out[k+2]=b/a;out[k+3]=a/(SUPER*SUPER)*255;}
 }
 return out;
}

/** Use the actual drawn pose, with the initial ball as the fallback before its first frame. */
export const faceFor=(q:Q|null):Q=>q??identity;

type Live={progress:number|null};
const live:Live={progress:null};
/** Load progress of the local model, 0..1, or null when nothing loads. Percent values above 1 are accepted. */
export function setFaviconLoad(value:number|null){live.progress=value===null?null:Math.max(0,Math.min(1,value>1?value/100:value));}

const readPalette=():Palette|null=>{
 const s=getComputedStyle(document.documentElement),paper=parseColor(s.getPropertyValue('--paper')),ink=parseColor(s.getPropertyValue('--ink')),accent=parseColor(s.getPropertyValue('--accent'));
 return paper&&ink&&accent?{paper,ink,accent}:null;
};

/** Where the live icon runs. Touch-only devices show no tab strip. Safari (WebKit without Chromium) barely honours a changed icon link,
 * and redrawing it while the page scrolls loaded the engine until CI pages crashed. Those keep the static icon (public/eight.svg). */
export function faviconWanted(ua:string,vendor:string,coarse:boolean){
 if(coarse)return false;
 const safari=/Apple/i.test(vendor)&&!/Chrom(e|ium)|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
 return !safari;
}

let started=false;
export function startFavicon(){
 if(started||typeof document==='undefined')return;
 started=true;
 if(!faviconWanted(navigator.userAgent,navigator.vendor||'',matchMedia('(pointer: coarse)').matches))return;
 const link=document.querySelector<HTMLLinkElement>('link[rel~=icon]');if(!link)return;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 let key='';
 const draw=()=>{
  // Keep the existing icon byte-for-byte while the tab is hidden. Resume from the painted pose on return.
  if(document.hidden)return;
  const palette=readPalette();if(!palette)return;
  const seen=readDrawnPose()??readBallState()?.q??null,q=faceFor(seen as Q|null);
  const dark=document.documentElement.dataset.theme==='dark'?1:0;
  const progress=live.progress===null?null:Math.round(live.progress*64)/64;
  const next=[q.map(v=>v.toFixed(3)).join(','),palette.paper,palette.ink,palette.accent,dark,progress].join('|');
  if(next===key)return;
  key=next;
  const image=ctx.createImageData(SIZE,SIZE);image.data.set(renderBall(q,palette,{lightShift:dark,progress}));
  ctx.putImageData(image,0,0);
  link.type='image/png';link.href=canvas.toDataURL('image/png');
  document.documentElement.dataset.faviconKey=next;
 };
 draw();
 // The icon follows the painted pose (page-change turn and boot included). 60 ms keeps a one-turn spin readable at 16 px.
 // An idle page costs one comparison per tick.
 setInterval(draw,60);
 document.addEventListener('visibilitychange',draw);
}
