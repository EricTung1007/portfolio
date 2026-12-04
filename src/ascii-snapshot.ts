// Preserve the visible character surface, not pixels. Transitions re-render
// each glyph at its continuously changing camera scale.
export type AsciiGlyph={x:number;y:number;glyph:string;alpha:number;color:string};
export type AsciiSurface={radius:number;size:number;cellWidth:number;cells:AsciiGlyph[];font:string};
const surfaces=new WeakMap<HTMLCanvasElement,AsciiSurface>();
export function rememberSurface(canvas:HTMLCanvasElement,surface:AsciiSurface){surfaces.set(canvas,surface);}
export function readSurface(canvas:HTMLCanvasElement|null){return canvas?surfaces.get(canvas):undefined;}
export function drawSurface(ctx:CanvasRenderingContext2D,surface:AsciiSurface,x:number,y:number,radius:number,opacity:number,w:number,h:number,material=0,roll=0){
 if(opacity<=0||radius<=0)return;
 const scale=radius/surface.radius,size=surface.size*scale,cw=surface.cellWidth*scale,cos=Math.cos(roll),sin=Math.sin(roll);
 ctx.save();ctx.font='600 '+size+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';
 for(const cell of surface.cells){const px=x+(cell.x*cos-cell.y*sin)*scale,py=y+(cell.x*sin+cell.y*cos)*scale;if(px+cw<0||px-cw>w||py+size<0||py-size>h||cell.glyph===' ')continue;ctx.globalAlpha=cell.alpha*opacity;ctx.fillStyle=cell.color;const ix=cell.x/surface.radius,iy=cell.y/surface.radius,threshold=((Math.sin(ix*31+iy*73)*43758.5453)%1+1)%1;const converted=threshold<material;const disc=ix*ix+iy*iy<.21,number=Math.abs(Math.hypot(ix/.15,(iy+.15)/.15)-1)<.25||Math.abs(Math.hypot(ix/.17,(iy-.15)/.17)-1)<.23;const target=disc&&!number?'.':number?'@':'#';ctx.fillText(converted?target:cell.glyph,px,py,cw*1.02);}
 ctx.restore();
}
