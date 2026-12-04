// Preserve the visible character surface, not pixels. Transitions re-render
// each glyph at its continuously changing camera scale.
export type AsciiGlyph={x:number;y:number;glyph:string;alpha:number;color:string};
export type AsciiSurface={radius:number;size:number;cellWidth:number;cells:AsciiGlyph[];font:string};
const surfaces=new WeakMap<HTMLCanvasElement,AsciiSurface>();
export function rememberSurface(canvas:HTMLCanvasElement,surface:AsciiSurface){surfaces.set(canvas,surface);}
export function readSurface(canvas:HTMLCanvasElement|null){return canvas?surfaces.get(canvas):undefined;}
export function drawSurface(ctx:CanvasRenderingContext2D,surface:AsciiSurface,x:number,y:number,radius:number,opacity:number,w:number,h:number,material=0){
 if(opacity<=0||radius<=0)return;
 const scale=radius/surface.radius,size=surface.size*scale,cw=surface.cellWidth*scale;
 ctx.save();ctx.font='600 '+size+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';
 for(const cell of surface.cells){const px=x+cell.x*scale,py=y+cell.y*scale;if(px+cw<0||px-cw>w||py+size<0||py-size>h||cell.glyph===' ')continue;ctx.globalAlpha=cell.alpha*opacity;ctx.fillStyle=cell.color;const ix=cell.x/surface.radius,iy=cell.y/surface.radius,threshold=((Math.sin(ix*31+iy*73)*43758.5453)%1+1)%1;const converted=threshold<material;const disc=ix*ix+iy*iy<.21,number=Math.abs(Math.hypot(ix/.15,(iy+.15)/.15)-1)<.25||Math.abs(Math.hypot(ix/.17,(iy-.15)/.17)-1)<.23;const target=disc&&!number?'.':number?'@':'#';ctx.fillText(converted?target:cell.glyph,px,py,cw*1.02);}
 ctx.restore();
}

/** During the return camera movement the shell is ray-cast in object space.
 * The last part blends to the complete saved raster (including answer text). */
export function drawReturningSphere(ctx:CanvasRenderingContext2D,surface:AsciiSurface,q:number[],x:number,y:number,radius:number,opacity:number,ink:string,accent:string,dark:boolean,w:number,h:number){
 if(opacity<=0||radius<=0)return;
 const size=Math.max(4,Math.min(radius*.20,surface.size*radius/surface.radius)),cw=size*surface.cellWidth/surface.size,ch=size*1.14;
 const [a,b,c,d]=q;
 const ramp=' .,:;-=+*#%@';
 ctx.save();ctx.font='600 '+size+'px '+surface.font;ctx.textAlign='center';ctx.textBaseline='middle';
 const startX=Math.max(-Math.ceil(radius/cw),Math.floor((-x-cw)/cw)),endX=Math.min(Math.ceil(radius/cw),Math.ceil((w-x+cw)/cw)),startY=Math.max(-Math.ceil(radius/ch),Math.floor((-y-ch)/ch)),endY=Math.min(Math.ceil(radius/ch),Math.ceil((h-y+ch)/ch));
 for(let i=startX;i<=endX;i++)for(let j=startY;j<=endY;j++){
  const sx=i*cw/radius,sy=j*ch/radius,rr=sx*sx+sy*sy;if(rr>=1)continue;const z=Math.sqrt(1-rr);
  const ox=(1-2*b*b-2*c*c)*sx+(2*a*b+2*c*d)*sy+(2*a*c-2*b*d)*z,oy=(2*a*b-2*c*d)*sx+(1-2*a*a-2*c*c)*sy+(2*b*c+2*a*d)*z,oz=(2*a*c+2*b*d)*sx+(2*b*c-2*a*d)*sy+(1-2*a*a-2*b*b)*z;
  const disc=oz>.855,number=disc&&(Math.abs(Math.hypot(ox/.125,(oy+.13)/.144)-1)<.25||Math.abs(Math.hypot(ox/.149,(oy-.135)/.16)-1)<.23),back=oz<-.875,rim=back&&oz>-.90,triangle=back&&oy>-.27&&oy<.30&&Math.abs(ox)<(.30-oy)*.76,edge=triangle&&(oy<-.23||Math.abs(ox)>(.30-oy)*.76-.035);
  const light=Math.max(0,Math.min(1,.38+z*.40-sx*(.24-(dark?.30:0))-sy*.30)),spec=Math.pow(Math.max(0,z*.83-sx*(.38-(dark?.48:0))-sy*.39),10);
  const density=disc&&!number?Math.max(.04,Math.min(.35,.08+(1-light)*.23)):Math.max(.12,Math.min(1,.88-light*.30-spec*.72));
  const glyph=number?'@':back?(rim?'=':edge?'+':triangle?':':'.'):ramp[Math.round(density*(ramp.length-1))];
  if(glyph===' ')continue;ctx.fillStyle=back?accent:ink;ctx.globalAlpha=opacity*(back?(rim?.60:edge?.58:.26):disc&&!number?.76:Math.max(.65,Math.min(1,.66+z*.32)));ctx.fillText(glyph,x+i*cw,y+j*ch,cw*1.02);
 }
 ctx.restore();
}
