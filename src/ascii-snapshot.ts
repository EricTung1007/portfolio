// Preserve the visible character surface, not pixels. Transitions re-render
// each glyph at its continuously changing camera scale.
export type AsciiGlyph={x:number;y:number;glyph:string;alpha:number;color:string};
export type AsciiSurface={radius:number;size:number;cellWidth:number;cells:AsciiGlyph[];font:string};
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
