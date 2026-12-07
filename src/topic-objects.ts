// Three small sculptures that live inside the ball: the Ouroboros, the Thinker and the quill.
// Each one is a signed distance field in model space (y up, +x is where the figure faces), ray-marched cell by cell
// with an orthographic ray, exactly the way 42's Deep Thought is ray-cast. Original geometry, no assets.
import type {Topic} from './ball-topic.js';

export type Part={id:number;/** 0 body, 1 lit (accent) */lit:boolean;u:number;v:number};
export type Sculpture={
 topic:Topic;
 /** The exact field, when `distance` is a baked copy: used once per hit to leave the part id for `shade`. */
 settle?:(x:number,y:number,z:number)=>number;
 /** Radius of the sphere that holds the whole piece (model units). */
 bound:number;
 /** Signed distance from (x,y,z). `clock` is seconds of the object's own time (used for idle shimmer only). */
 distance(x:number,y:number,z:number):number;
 /** Surface appearance at a hit: glyph, accent or ink, 0..1 darkness bias. Written into `out`. */
 shade(x:number,y:number,z:number,nx:number,ny:number,nz:number,shine:number,clock:number,out:Shade):void;
 /** Free-floating points that are not part of the field (the Thinker's sparks): model position and 0..1 strength. */
 sparks?(clock:number):{x:number;y:number;z:number;a:number}[];
 /** Where the piece rests when nobody has turned it: radians about x (tilt) and y (yaw). */
 start:{tilt:number;yaw:number;roll:number};
};
export type Shade={glyph:string;accent:boolean;alpha:number};

const RAMP='.:;-=+*#%@';
const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smin=(a:number,b:number,k:number)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};

function capsule(px:number,py:number,pz:number,ax:number,ay:number,az:number,bx:number,by:number,bz:number,r0:number,r1=r0){
 const pax=px-ax,pay=py-ay,paz=pz-az,bax=bx-ax,bay=by-ay,baz=bz-az;
 const h=clamp((pax*bax+pay*bay+paz*baz)/(bax*bax+bay*bay+baz*baz));
 return Math.hypot(pax-bax*h,pay-bay*h,paz-baz*h)-mix(r0,r1,h);
}
function ellipsoid(px:number,py:number,pz:number,cx:number,cy:number,cz:number,rx:number,ry:number,rz:number){
 const x=(px-cx)/rx,y=(py-cy)/ry,z=(pz-cz)/rz,k0=Math.hypot(x,y,z);
 if(k0<1e-9)return -Math.min(rx,ry,rz);
 const k1=Math.hypot(x/rx,y/ry,z/rz);
 return k0*(k0-1)/Math.max(k1,1e-9);
}
function box(px:number,py:number,pz:number,cx:number,cy:number,cz:number,hx:number,hy:number,hz:number,round:number){
 const qx=Math.abs(px-cx)-hx+round,qy=Math.abs(py-cy)-hy+round,qz=Math.abs(pz-cz)-hz+round;
 return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-round;
}
const shadeRamp=(shine:number,bias=0)=>RAMP[clamp(Math.floor((1-shine)*13)+1+bias,0,9)];

// ---------------------------------------------------------------------------------------------------------------
// Ouroboros. A tube around a ring, thin at the tail and thick at the head. The head is an ellipsoid whose snout
// closes on the tail's tip, so the loop reads as one animal eating itself. Scales are a diamond lattice in
// (distance along the body, angle around it); a pulse of light travels along the body once every ~7 s.
const RING=.66,HEAD_AT=-.5,TAIL_AT=-.14;
const HEAD_C=Math.cos(HEAD_AT),HEAD_S=Math.sin(HEAD_AT),TWO_PI=Math.PI*2;
/** Body radius as a function of the angle around the ring; negative in the gap, where there is no body. */
function bodyRadius(phi:number){
 // phi runs from the tail tip (TAIL_AT) around to the neck (HEAD_AT + 2pi).
 const s=(phi-TAIL_AT)/(TWO_PI+HEAD_AT-TAIL_AT);
 if(s<0||s>1)return -.2;
 const swell=Math.sin(Math.min(1,s*1.25)*Math.PI*.5);
 return .035+.092*swell*swell*(1-.1*(1-s))+.016*Math.sin(s*18)*swell;
}
let ouroPart=0,ouroU=0,ouroV=0;
function ouroDistance(x:number,y:number,z:number){
 const rho=Math.hypot(x,y);let phi=Math.atan2(y,x);if(phi<TAIL_AT)phi+=TWO_PI;
 const body=Math.hypot(rho-RING,z)-bodyRadius(phi);
 // head, in its own frame: u forward along the ring, v outward, w across
 const hx=x-RING*HEAD_C,hy=y-RING*HEAD_S,u=-hx*HEAD_S+hy*HEAD_C,v=hx*HEAD_C+hy*HEAD_S;
 const skull=ellipsoid(u,v,z,.1,.01,0,.3,.158,.15);
 const brow=ellipsoid(u,v,z,.04,.07,0,.15,.1,.15);
 const head=smin(skull,brow,.06);
 ouroPart=head<body?1:0;
 return smin(body,head,.05);
}
function ouroShade(x:number,y:number,z:number,nx:number,ny:number,nz:number,shine:number,clock:number,out:Shade){
 const rho=Math.hypot(x,y);let phi=Math.atan2(y,x);if(phi<TAIL_AT)phi+=TWO_PI;
 const s=clamp((phi-TAIL_AT)/(TWO_PI+HEAD_AT-TAIL_AT)),theta=Math.atan2(z,rho-RING);
 out.accent=false;out.alpha=.9;
 const hx=x-RING*HEAD_C,hy=y-RING*HEAD_S,u=-hx*HEAD_S+hy*HEAD_C,v=hx*HEAD_C+hy*HEAD_S;
 if(ouroPart===1){
  // eyes sit on both sides of the head, a little ahead of the brow
  const eye=Math.hypot(u-.12,v-.05,Math.abs(z)-.092);
  if(eye<.034){out.glyph='@';out.accent=true;out.alpha=.7+.3*Math.sin(clock*2.1);return;}
  if(eye<.052){out.glyph='O';out.alpha=1;return;}
  // nostril and the line of the mouth
  if(Math.hypot(u-.3,v-.045,Math.abs(z)-.03)<.02){out.glyph='o';out.alpha=1;return;}
  if(Math.abs(v+.015)<.014&&u>.04&&Math.abs(z)<.115){out.glyph='-';out.alpha=1;return;}
  out.glyph=shadeRamp(shine,1);return;
 }
 // scales: a diamond lattice, a belly stripe on the inside of the ring, a ridge along the back
 const a=Math.floor(s*92),b=Math.floor((theta+Math.PI)/TWO_PI*12),diamond=(a+b)&1;
 const belly=Math.abs(Math.atan2(z,rho-RING)+Math.PI/2)<.5;
 const glow=Math.abs(((s-clock*.14)%1+1)%1-.5);
 if(glow>.46){out.glyph=diamond?'*':'+';out.accent=true;out.alpha=.55+(glow-.46)*10;return;}
 if(belly){out.glyph=a&1?'=':'-';out.alpha=.78;return;}
 out.glyph=shadeRamp(shine,diamond?1:0);
 if(Math.abs(Math.atan2(z,rho-RING)-Math.PI/2)<.12){out.glyph='#';out.alpha=1;}
}
export const ouroboros:Sculpture={topic:'ouroboros',bound:.9,distance:ouroDistance,shade:ouroShade,start:{tilt:.95,yaw:.35,roll:-.25}};

// ---------------------------------------------------------------------------------------------------------------
// The Thinker. A seated figure on a rock: weight forward, chin on the fist, elbow on the knee. Original blocking in the
// famous silhouette; limbs are capsules, the head and pelvis ellipsoids. Three small sparks circle the head.
let thinkerPart=0;
const DY=.28;
function thinkerDistance(x:number,y0:number,z:number){
 const y=y0-DY;
 const rock=Math.min(box(x,y,z,-.22,-.6,0,.34,.14,.3,.06),box(x,y,z,-.4,-.44,0,.15,.2,.25,.05));
 const plinth=box(x,y,z,.12,-.8,0,.5,.035,.36,.02);
 const stone=Math.min(rock,plinth);
 // right-hand side of the picture is the figure's front (+x); z+ is its near side
 const pelvis=ellipsoid(x,y,z,-.12,-.36,0,.2,.15,.23);
 const torso=capsule(x,y,z,-.1,-.28,0,.14,.1,0,.16,.19);
 const shoulders=capsule(x,y,z,.16,.12,-.25,.16,.12,.25,.085);
 const neck=capsule(x,y,z,.18,.15,0,.3,.14,0,.07);
 const head=ellipsoid(x,y,z,.4,.1,.02,.125,.135,.108);
 const legNear=Math.min(capsule(x,y,z,-.1,-.38,.15,.34,-.33,.17,.115,.085),capsule(x,y,z,.34,-.33,.17,.27,-.69,.17,.085,.058));
 const legFar=Math.min(capsule(x,y,z,-.1,-.38,-.15,.3,-.37,-.17,.115,.085),capsule(x,y,z,.3,-.37,-.17,.21,-.73,-.17,.085,.058));
 const footNear=ellipsoid(x,y,z,.31,-.75,.17,.15,.055,.08),footFar=ellipsoid(x,y,z,.25,-.76,-.17,.15,.055,.08);
 const armNear=Math.min(capsule(x,y,z,.15,.09,.26,.3,-.25,.24,.08,.068),capsule(x,y,z,.3,-.25,.24,.44,-.05,.1,.064,.056));
 const fist=ellipsoid(x,y,z,.45,-.04,.08,.075,.065,.07);
 const armFar=Math.min(capsule(x,y,z,.15,.09,-.26,.2,-.17,-.3,.07,.06),capsule(x,y,z,.2,-.17,-.3,.4,-.27,-.2,.058,.05));
 const hand=ellipsoid(x,y,z,.46,-.28,-.19,.08,.035,.055);
 const figure=Math.min(smin(smin(pelvis,torso,.08),smin(shoulders,neck,.05),.05),head,legNear,legFar,footNear,footFar,armNear,fist,armFar,hand);
 const body=smin(figure,stone,.01);
 thinkerPart=stone<figure?0:1;
 return body;
}
function thinkerShade(x:number,y0:number,z:number,nx:number,ny:number,nz:number,shine:number,clock:number,out:Shade){
 out.accent=false;out.alpha=.92;
 const y=y0-DY;
 if(thinkerPart===0){
  // rock: rough, with a few cracks
  const crack=(Math.floor(x*23)*7+Math.floor(y*19)*13+Math.floor(z*21)*5)%11===0;
  out.glyph=crack?'/':shadeRamp(shine,1);out.alpha=.85;return;
 }
 // the figure is the accent colour, the stone is ink, so the Thinker stands out of his rock
 out.glyph=shadeRamp(shine,0);out.accent=true;out.alpha=.95;
}
/** Thought: three sparks on slow, unequal orbits above the head (model units, before the figure is scaled). */
function thinkerSparks(clock:number){
 return sparkList.map((k)=>{const a=clock*.9+k*2.094;return {x:.4+Math.cos(a)*.17,y:.37+DY+.045*Math.sin(clock*1.7+k*2),z:.02+Math.sin(a)*.17,a:.55+.45*Math.sin(clock*3+k)};});
}
const sparkList=[0,1,2];
/** A sculpture blown up about its own centre, so it fills the ball's opening. */
function scaled(s:Sculpture,k:number):Sculpture{
 return {...s,bound:s.bound*k,distance:(x,y,z)=>s.distance(x/k,y/k,z/k)*k,sparks:s.sparks?(clock)=>s.sparks!(clock).map(p=>({...p,x:p.x*k,y:p.y*k,z:p.z*k})):undefined,shade:(x,y,z,nx,ny,nz,shine,clock,out)=>s.shade(x/k,y/k,z/k,nx,ny,nz,shine,clock,out)};
}
export const thinker:Sculpture=scaled({topic:'minerva',bound:.92,distance:thinkerDistance,shade:thinkerShade,sparks:thinkerSparks,start:{tilt:.14,yaw:.3,roll:0}},1.3);

// ---------------------------------------------------------------------------------------------------------------
// The quill. A curved shaft, a vane that swells and tapers with barbs slanting away from the shaft, a cut nib and one
// drop of ink. The vane is a thin sheet, so it disappears edge-on: that is how a feather turns.
const Q0=[-.46,-.78,0],Q1=[.5,.82,0];
const qAx=Q1[0]-Q0[0],qAy=Q1[1]-Q0[1],QLEN=Math.hypot(qAx,qAy),qux=qAx/QLEN,quy=qAy/QLEN;
/** Coordinates in the feather's own frame: a along the shaft 0..1, b across (positive = right of the shaft), c off the plane. */
function featherFrame(x:number,y:number,z:number){
 const px=x-Q0[0],py=y-Q0[1];
 const along=px*qux+py*quy,side=-px*quy+py*qux;
 // the shaft bows toward the tip, so the feather curls like a real one
 const a=along/QLEN,bow=.07*Math.sin(Math.PI*clamp(a))*(a>0?1:0);
 return {a,b:side-bow,c:z};
}
let quillPart=0;
function quillDistance(x:number,y:number,z:number){
 const {a,b,c}=featherFrame(x,y,z);
 // shaft: tapering round bar
 const t=clamp(a),shaft=Math.hypot(b,c)-mix(.028,.011,t)+(a<-.01?(-a-.01)*3:0)+(a>1?(a-1)*3:0);
 // vane: a leaf in the (a,b) plane; asymmetric, wider on the left, with a notch cut near the tip
 const lo=.26,hi=.99;
 let vane=1;
 if(a>lo-.02&&a<hi+.02){
  const f=clamp((a-lo)/(hi-lo)),prof=Math.pow(Math.sin(Math.PI*Math.pow(f,.8)),.9);
  const half=(b<0?.19:.13)*prof+.012;
  vane=Math.max(Math.abs(b)-half,Math.abs(c)-.012,(lo-a)*1.4,(a-hi)*1.4);
  // a split in the vane, as a real feather gets: a slanted cut from the edge toward the shaft
  if(Math.abs(b)>.04)vane=Math.max(vane,.011-Math.abs(a-.62-.35*(Math.abs(b)-.04)));
 }
 // nib: a short cone on the end, cut at an angle
 const nib=Math.hypot(b,c)-mix(.022,.004,clamp((-a+.02)/.09))+(a>0?1:0)*.3+(a<-.1?(-a-.1)*3:0);
 quillPart=shaft<=Math.min(vane,nib)?0:vane<nib?1:2;
 return Math.min(shaft,vane,nib);
}
function quillShade(x:number,y:number,z:number,nx:number,ny:number,nz:number,shine:number,clock:number,out:Shade){
 const {a,b}=featherFrame(x,y,z);
 out.accent=false;out.alpha=.9;
 if(quillPart===2||a<-.02){out.glyph=a<-.06?'@':'#';out.accent=a<-.07;out.alpha=1;return;}
 if(quillPart===0){out.glyph=a>.25?'|':'#';out.alpha=1;return;}
 // barbs: slanted strokes, mirrored across the shaft, brighter near the shaft
 const slant=Math.floor((a*95+Math.abs(b)*38))&1;
 out.glyph=slant?(b>0?'/':'\\'):(shine>.55?'.':':');
 out.alpha=.55+.4*clamp(1-Math.abs(b)/.2)+.15*shine;
 if(Math.abs(b)<.012){out.glyph='|';out.alpha=1;}
}
export const quill:Sculpture={topic:'novel',bound:1.0,distance:quillDistance,shade:quillShade,start:{tilt:.1,yaw:.55,roll:0}};

export const sculptures:Record<Topic,Sculpture>={ouroboros,minerva:thinker,novel:quill};

// ---------------------------------------------------------------------------------------------------------------
/** Result of one ray. `t` is the distance along the ray in the caller's units (the ray's direction need not be unit). */
export type Marched={hit:boolean;t:number;x:number;y:number;z:number;nx:number;ny:number;nz:number};
export const marched:Marched={hit:false,t:0,x:0,y:0,z:0,nx:0,ny:0,nz:0};
const STEPS=44,EPS=.0045;
/** Sphere-trace the ray o + t d against a sculpture. d must have length `len` (any), o is in model units. */
export function march(s:Sculpture,ox:number,oy:number,oz:number,dx:number,dy:number,dz:number):boolean{
 const len=Math.hypot(dx,dy,dz),ux=dx/len,uy=dy/len,uz=dz/len;
 // enter the bounding sphere
 const b=ox*ux+oy*uy+oz*uz,c=ox*ox+oy*oy+oz*oz-s.bound*s.bound,disc=b*b-c;
 marched.hit=false;if(disc<0)return false;
 const root=Math.sqrt(disc);let d=Math.max(0,-b-root);const end=-b+root;
 for(let i=0;i<STEPS&&d<end;i++){
  const px=ox+ux*d,py=oy+uy*d,pz=oz+uz*d,dist=s.distance(px,py,pz);
  if(dist<EPS){
   const h=.012,
    ax=s.distance(px+h,py,pz)-s.distance(px-h,py,pz),ay=s.distance(px,py+h,pz)-s.distance(px,py-h,pz),az=s.distance(px,py,pz+h)-s.distance(px,py,pz-h),n=Math.hypot(ax,ay,az)||1;
   (s.settle??s.distance)(px,py,pz); // leave the part id for shade()
   marched.hit=true;marched.t=d/len;marched.x=px;marched.y=py;marched.z=pz;marched.nx=ax/n;marched.ny=ay/n;marched.nz=az/n;
   return true;
  }
  d+=Math.max(.004,dist*.8);
 }
 return false;
}

// ---------------------------------------------------------------------------------------------------------------
// A field with many parts (the Thinker has sixteen) is baked once into a grid of distances and read back with trilinear
// interpolation: a ray step costs eight lookups instead of sixteen capsules. The bake runs in small slices between frames,
// so the ball opens a beat later the first time, never with a hitch. Texture and part ids still come from the exact field.
type Baker={sculpture:Sculpture;slice:(ms:number)=>boolean};
function baker(s:Sculpture,half:[number,number,number],h:number):Baker{
 const [hx,hy,hz]=half,nx=Math.ceil(2*hx/h)+1,ny=Math.ceil(2*hy/h)+1,nz=Math.ceil(2*hz/h)+1,data=new Float32Array(nx*ny*nz);let next=0;
 const slice=(ms:number)=>{
  const end=performance.now()+ms,total=nx*ny*nz;
  while(next<total&&performance.now()<end){
   for(let n=0;n<256&&next<total;n++,next++){const i=next%nx,j=Math.floor(next/nx)%ny,k=Math.floor(next/(nx*ny));data[next]=s.distance(i*h-hx,j*h-hy,k*h-hz);}
  }
  return next>=total;
 };
 const at=(i:number,j:number,k:number)=>data[(k*ny+j)*nx+i];
 const distance=(x:number,y:number,z:number)=>{
  const cx=clamp(x,-hx,hx),cy=clamp(y,-hy,hy),cz=clamp(z,-hz,hz),out=Math.hypot(x-cx,y-cy,z-cz);
  const gx=(cx+hx)/h,gy=(cy+hy)/h,gz=(cz+hz)/h,i=Math.min(nx-2,Math.floor(gx)),j=Math.min(ny-2,Math.floor(gy)),k=Math.min(nz-2,Math.floor(gz)),fx=gx-i,fy=gy-j,fz=gz-k;
  const c00=at(i,j,k)*(1-fx)+at(i+1,j,k)*fx,c10=at(i,j+1,k)*(1-fx)+at(i+1,j+1,k)*fx,c01=at(i,j,k+1)*(1-fx)+at(i+1,j,k+1)*fx,c11=at(i,j+1,k+1)*(1-fx)+at(i+1,j+1,k+1)*fx;
  return (c00*(1-fy)+c10*fy)*(1-fz)+(c01*(1-fy)+c11*fy)*fz+out;
 };
 return {sculpture:{...s,distance,settle:s.distance},slice};
}
const bakers:Partial<Record<Topic,Baker>>={};
const baked:Partial<Record<Topic,Sculpture>>={};
/** The sculpture to draw for a topic, or null while its bake is still running. */
export function sculptureFor(topic:Topic):Sculpture|null{return topic==='minerva'?baked.minerva??null:sculptures[topic];}
/** Give the bake of a topic a slice of time. True once the sculpture is ready to draw. */
export function prepareSculpture(topic:Topic,budgetMs=6):boolean{
 if(topic!=='minerva')return true;
 if(baked.minerva)return true;
 const b=bakers.minerva??=baker(sculptures.minerva,[.95,.95,.7],.04);
 if(b.slice(budgetMs)){baked.minerva=b.sculpture;return true;}
 return false;
}
