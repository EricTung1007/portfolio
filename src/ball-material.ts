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
