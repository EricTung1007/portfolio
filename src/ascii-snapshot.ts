import {inverseRotate,type Q} from './ball-geometry.js';
import {sampleBallMaterial,windowGlyph,drawBallWindow,type WindowTexture} from './ball-material.js';
// Preserve the visible character surface, not pixels. Transitions re-render
// each glyph at its continuously changing camera scale.
export type AsciiGlyph={x:number;y:number;glyph:string;alpha:number;color:string};
export type AsciiSurface={radius:number;size:number;cellWidth:number;cells:AsciiGlyph[];font:string;instrument?:boolean;hasFortune?:boolean;window?:WindowTexture;ring?:{x:number;y:number;z:number;glyph:string;alpha:number}[]};
const surfaces=new WeakMap<HTMLCanvasElement,AsciiSurface>();
export function rememberSurface(canvas:HTMLCanvasElement,surface:AsciiSurface){surfaces.set(canvas,surface);}
export function readSurface(canvas:HTMLCanvasElement|null){return canvas?surfaces.get(canvas):undefined;}
export function drawSurface(ctx:CanvasRenderingContext2D,surface:AsciiSurface,x:number,y:number,radius:number,opacity:number,w:number,h:number){
 if(opacity<=0||radius<=0)return;
 const scale=radius/surface.radius,size=surface.size*scale,cw=surface.cellWidth*scale;
 ctx.save();ctx.font='600 '+size+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';
 for(const cell of surface.cells){const px=x+cell.x*scale,py=y+cell.y*scale;if(px+cw<0||px-cw>w||py+size<0||py-size>h||cell.glyph===' ')continue;ctx.globalAlpha=cell.alpha*opacity;ctx.fillStyle=cell.color;ctx.fillText(cell.glyph,px,py,cw*1.02);}
 ctx.restore();
}

/** The same shell is ray-cast in object space in both camera directions.
 * Near the saved pose the complete captured surface preserves its answer text. */
export function drawTransitionSphere(ctx:CanvasRenderingContext2D,surface:AsciiSurface,q:number[],x:number,y:number,radius:number,opacity:number,ink:string,accent:string,lightShift:number,w:number,h:number){
 if(opacity<=0||radius<=0)return;
 const size=Math.max(4,Math.min(radius*.20,surface.size*radius/surface.radius)),cw=size*surface.cellWidth/surface.size,ch=size*1.14;
 const pose=q as Q;
 ctx.save();ctx.font='600 '+size+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';
 const startX=Math.max(-Math.ceil(radius/cw),Math.floor((-x-cw)/cw)),endX=Math.min(Math.ceil(radius/cw),Math.ceil((w-x+cw)/cw)),startY=Math.max(-Math.ceil(radius/ch),Math.floor((-y-ch)/ch)),endY=Math.min(Math.ceil(radius/ch),Math.ceil((h-y+ch)/ch));
 for(let i=startX;i<=endX;i++)for(let j=startY;j<=endY;j++){
  const sx=i*cw/radius,sy=j*ch/radius,rr=sx*sx+sy*sy;if(rr>=1)continue;const z=Math.sqrt(1-rr);
  const [ox,oy,oz]=inverseRotate(pose,sx,sy,z),m=sampleBallMaterial(sx,sy,z,ox,oy,oz,lightShift);
  const glyph=m.windowFace?windowGlyph(m,!!surface.instrument,!!surface.hasFortune):m.glyph;
  if(glyph===' ')continue;
  ctx.fillStyle=m.windowFace?accent:ink;ctx.globalAlpha=opacity*(m.windowFace?(m.rim?.60:m.triangleEdge?.58:.26):m.alpha);
  ctx.fillText(glyph,x+i*cw,y+j*ch,cw*1.02);
 }
 if(surface.window)drawBallWindow(ctx,surface.window,pose,x,y,radius,accent,1,1,opacity);
 ctx.restore();
}

/** The orbital ribbon retracts into the shell along the same camera path.
 * The original glyph order is retained; rear glyphs are physically occluded. */
export function drawOrbitRibbon(ctx:CanvasRenderingContext2D,surface:AsciiSurface,x:number,y:number,R:number,open:number,front:boolean,accent:string){
 if(!surface.ring?.length||open<=0)return;
 ctx.save();ctx.font='600 '+Math.max(4,Math.min(14,R*.105))+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=accent;
 for(const g of surface.ring){if((g.z>=0)!==front)continue;const scale=.60+.40*open,px=g.x*scale,py=g.y*scale; if(px*px+py*py<1&&g.z<0)continue;ctx.globalAlpha=g.alpha*Math.min(1,open*5);ctx.fillText(g.glyph,x+px*R,y+py*R);}
 ctx.restore();
}
