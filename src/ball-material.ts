import {forwardRotate,type Q} from './ball-geometry.js';
import {oracleLines} from './ball-behavior.js';
// The canonical material of the one physical oracle. Projection and camera
// ownership may change; number, window and shell shading must not.
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function eight(x:number,y:number){
 // Two joined oval strokes, not a screen-space overlay. Coordinates are fixed on the sphere.
 const top=Math.abs(Math.hypot(x/.125,(y+.13)/.144)-1)<.25;
 const bottom=Math.abs(Math.hypot(x/.149,(y-.135)/.16)-1)<.23;
 return top||bottom;
}
const blackRamp=' .,:;-=+*#%@';

export function sampleBallMaterial(sx:number,sy:number,z:number,ox:number,oy:number,oz:number,lightShift:number,contactSpec=0){
 const disc=oz>.855,number=disc&&eight(ox,oy),windowFace=oz<-.875;
 const triangle=windowFace&&oy>-.27&&oy<.30&&Math.abs(ox)<(.30-oy)*.76;
 const rim=windowFace&&oz>-.90,triangleEdge=triangle&&(oy<-.23||Math.abs(ox)>(.30-oy)*.76-.035);
 const light=clamp(.38+z*.40-sx*(.24-lightShift*.30)-sy*.30,0,1);
 const spec=Math.pow(Math.max(0,z*.83-sx*(.38-lightShift*.48)-sy*.39),10);
 const density=disc&&!number?clamp(.08+(1-light)*.23,.04,.35):clamp(.88-light*.30-spec*.72-contactSpec,.12,1);
 const glyph=number?'@':blackRamp[Math.min(blackRamp.length-1,Math.round(density*(blackRamp.length-1)))];
 const alpha=disc&&!number?.76:clamp(.66+z*.32,.65,1);
 return {disc,number,windowFace,triangle,rim,triangleEdge,glyph,alpha};
}
export function windowGlyph(material:ReturnType<typeof sampleBallMaterial>,instrument:boolean,hasFortune:boolean){
 return material.rim?'=':instrument?' ':material.triangleEdge?'+':material.triangle?(hasFortune?' ':':'):'.';
}

export type WindowTexture={text:string;lang:'en'|'zh';instrument:boolean;reveal:number;font:string};
export function drawBallWindow(ctx:CanvasRenderingContext2D,texture:WindowTexture,q:Q,cx:number,cy:number,R:number,accent:string,stretchX=1,stretchY=1,opacity=1,keep?:(u:number,v:number,depth:number)=>boolean,upright=false){
 if(!texture.text||opacity<=0)return 0;
 const {text,lang,instrument,reveal,font:textFont}=texture;
 const lines=oracleLines(text,lang==='zh');
 const spacing=instrument?(lang==='zh'?.22:.080):(lang==='zh'?.137:.066),leading=.153,font=R*(instrument?(lang==='zh'?.20:.133):(lang==='zh'?.125:.112));
 let painted=0;ctx.save();ctx.font='700 '+font+'px '+textFont;ctx.fillStyle=accent;
 for(let row=0;row<lines.length;row++){const chars=Array.from(lines[row]);for(let col=0;col<chars.length;col++){
  if(chars[col]===' ')continue;
  const u=(col-(chars.length-1)/2)*spacing,v=(row-(lines.length-1)/2)*leading,depth=Math.sqrt(1-u*u-v*v);
  if(!Number.isFinite(depth)||depth<=0)continue;
  if(keep&&!keep(u,v,depth))continue;
  const world=forwardRotate(q,-u,v,-depth);if(world[2]<=.08)continue;
  const right=forwardRotate(q,-1,0,u/depth),down=forwardRotate(q,0,1,v/depth);
  if(right[0]*down[1]-right[1]*down[0]<=.04)continue;
  const alpha=opacity*clamp((reveal-row*.10-col*.014)*1.65,0,1)*clamp(world[2]*2,0,1);if(alpha<.01)continue;
  ctx.save();ctx.translate(cx+world[0]*R*stretchX,cy+world[1]*R*stretchY);if(upright)ctx.transform(Math.hypot(right[0],right[1])*stretchX,0,0,Math.hypot(down[0],down[1])*stretchY,0,0);else ctx.transform(right[0]*stretchX,right[1]*stretchY,down[0]*stretchX,down[1]*stretchY,0,0);ctx.globalAlpha=alpha;ctx.fillText(chars[col],0,0);ctx.restore();painted++;
 }}ctx.restore();return painted;
}
