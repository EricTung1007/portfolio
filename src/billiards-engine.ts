// Deterministic, fixed-step two-player eight-ball. Coordinates are table units.
export const W=1000,H=500,R=12,POCKET=27;
export const pockets=[[0,0],[W/2,0],[W,0],[0,H],[W/2,H],[W,H]] as const;
// Shared rail openings, swept pocket capture and aim prediction.
export function railOpen(axis:'x'|'y',coordinate:number){
 return axis==='x'?Math.min(Math.abs(coordinate),Math.abs(H-coordinate))<=POCKET:
 Math.min(Math.abs(coordinate),Math.abs(W/2-coordinate),Math.abs(W-coordinate))<=POCKET;
}
function pocketRay(x:number,y:number,dx:number,dy:number,limit:number){
 let d=limit,index=-1;
 for(let i=0;i<pockets.length;i++){
  const [px,py]=pockets[i],ax=px-x,ay=py-y;
  if(ax*ax+ay*ay<=POCKET*POCKET){d=0;index=i;continue;}
  if(dx===0&&dy===0)continue;
  const along=ax*dx+ay*dy,side=ax*ax+ay*ay-along*along;
  if(side>POCKET*POCKET)continue;
  const half=Math.sqrt(Math.max(0,POCKET*POCKET-side));
  if(along+half<0)continue;
  const hit=Math.max(0,along-half);
  if(hit<=d){d=hit;index=i;}
 }
 return {d,index};
}
function railRay(x:number,y:number,dx:number,dy:number,limit:number){
 let d=limit,hitX=false,hitY=false;
 const consider=(axis:'x'|'y',distance:number,coordinate:number)=>{
  if(distance<0||distance>d+1e-7||railOpen(axis,coordinate))return;
  if(distance<d-1e-7){d=distance;hitX=hitY=false;}
  if(axis==='x')hitX=true;else hitY=true;
 };
 if(dx!==0){const t=Math.max(0,((dx<0?R:W-R)-x)/dx);consider('x',t,y+t*dy);}
 if(dy!==0){const t=Math.max(0,((dy<0?R:H-R)-y)/dy);consider('y',t,x+t*dx);}
 return {d,hitX,hitY};
}
export type Ball={id:number;x:number;y:number;vx:number;vy:number;down:boolean;roll?:number};
export type Group='solid'|'stripe';
export type Match={balls:Ball[];player:0|1;groups:[Group|null,Group|null];phase:'aim'|'moving'|'place'|'end';breaking:boolean;first:number|null;rail:Set<number>;sunk:{id:number;pocket:number}[];called:number;winner:0|1|null;message:string;shots:number;foul?:'scratch'|'no-contact'|'wrong-ball'|'break'|'no-rail'};
const group=(id:number):Group=>id<8?'solid':'stripe';
const other=(p:0|1):0|1=>p===0?1:0;
export function rack():Match{
 const balls:Ball[]=[{id:0,x:220,y:H/2,vx:0,vy:0,down:false}];
 const ids=[1,9,2,10,8,3,11,4,12,5,6,13,7,14,15];let k=0;
 for(let row=0;row<5;row++)for(let j=0;j<=row;j++)balls.push({id:ids[k++],x:680+row*(R*2+.5)*Math.sqrt(3)/2,y:H/2+(j-row/2)*(R*2+.5),vx:0,vy:0,down:false});
 // Eight in center, opposing groups in the rear corners.
 return {balls,player:0,groups:[null,null],phase:'aim',breaking:true,first:null,rail:new Set(),sunk:[],called:-1,winner:null,message:'break',shots:0};
}
export function remaining(m:Match,p=m.player){const g=m.groups[p];return m.balls.filter(b=>!b.down&&b.id!==0&&b.id!==8&&(!g||group(b.id)===g)).length;}
export function shoot(m:Match,angle:number,power:number){
 if(m.phase!=='aim'||!Number.isFinite(angle)||!Number.isFinite(power)||power<.035||(!m.breaking&&remaining(m)===0&&m.called<0))return false;
 const c=m.balls[0];const speed=Math.min(1,power)*1500;
 c.vx=Math.cos(angle)*speed;c.vy=Math.sin(angle)*speed;m.phase='moving';m.first=null;m.sunk=[];m.rail.clear();m.shots++;m.foul=undefined;m.message='rolling';return true;
}
export function canPlace(m:Match,x:number,y:number){return m.phase==='place'&&x>=R&&x<=W-R&&y>=R&&y<=H-R&&pockets.every(p=>Math.hypot(x-p[0],y-p[1])>POCKET+R)&&m.balls.every(b=>b.id===0||b.down||Math.hypot(b.x-x,b.y-y)>2*R+.5);}
export function place(m:Match,x:number,y:number){if(!canPlace(m,x,y))return false;Object.assign(m.balls[0],{x,y,vx:0,vy:0,down:false});m.phase='aim';m.message='aim';return true;}
export function settle(m:Match){
 const p=m.player,q=other(p),g=m.groups[p],eight=m.sunk.find(s=>s.id===8),scratch=m.sunk.some(s=>s.id===0);
 const prior=m.balls.filter(b=>b.id!==0&&b.id!==8&&(!g||group(b.id)===g)&&(!b.down||m.sunk.some(s=>s.id===b.id))).length;
 const firstOK=m.first!==null&&(m.breaking?m.first!==8:g?(prior===0?m.first===8:m.first!==8&&group(m.first)===g):m.first!==8);
 const foul=scratch||!firstOK||(m.breaking?!m.sunk.some(s=>s.id!==0)&&m.rail.size<4:!m.sunk.some(s=>s.id!==0)&&m.rail.size===0);
 m.foul=foul?(scratch?'scratch':m.first===null?'no-contact':!firstOK?'wrong-ball':m.breaking?'break':'no-rail'):undefined;
 if(eight&&!m.breaking){m.winner=!foul&&g!==null&&prior===0&&eight.pocket===m.called?p:q;m.phase='end';m.message=m.winner===p?'win':'early-eight';return;}
 if(eight&&m.breaking){const b=m.balls.find(b=>b.id===8)!;let x=680;while(m.balls.some(o=>o.id!==8&&!o.down&&Math.hypot(o.x-x,o.y-H/2)<2*R+.5)&&x<W-R)x+=2*R+.5;Object.assign(b,{x:Math.min(W-R,x),y:H/2,down:false,vx:0,vy:0});}
 const object=m.sunk.filter(s=>s.id!==0&&s.id!==8);
 if(!m.breaking&&!foul&&!g&&object.length){const assigned=group(object[0].id);m.groups[p]=assigned;m.groups[q]=assigned==='solid'?'stripe':'solid';}
 const keep=!foul&&object.some(s=>!m.groups[p]||group(s.id)===m.groups[p]);
 m.breaking=false;m.called=-1;if(!keep)m.player=q;
 if(foul){m.balls[0].down=true;m.phase='place';m.message='foul';}else{m.phase='aim';m.message=keep?'continue':'turn';}
}
export function step(m:Match,dt:number){
 if(!Number.isFinite(dt)||dt<=0)return;
 let left=Math.min(dt,.25);
 while(left>1e-8&&m.phase==='moving'){const part=Math.min(left,1/240);stepSmall(m,part);left-=part;}
}
function stepSmall(m:Match,dt:number){
 if(m.phase!=='moving')return;
 const live=m.balls.filter(b=>!b.down);
 for(const b of live){
  let rail=false;
  if((b.x<R||b.x>W-R)&&!railOpen('x',b.y)){b.x=Math.max(R,Math.min(W-R,b.x));if(b.x===R&&b.vx<0||b.x===W-R&&b.vx>0)b.vx*=-.82;rail=true;}
  if((b.y<R||b.y>H-R)&&!railOpen('y',b.x)){b.y=Math.max(R,Math.min(H-R,b.y));if(b.y===R&&b.vy<0||b.y===H-R&&b.vy>0)b.vy*=-.82;rail=true;}
  const speed=Math.hypot(b.vx,b.vy),ux=speed?b.vx/speed:0,uy=speed?b.vy/speed:0,travel=speed*dt;
  const cushion=railRay(b.x,b.y,ux,uy,travel),pot=pocketRay(b.x,b.y,ux,uy,cushion.d);
  if(pot.index>=0){b.x+=ux*pot.d;b.y+=uy*pot.d;b.down=true;b.vx=b.vy=0;m.sunk.push({id:b.id,pocket:pot.index});continue;}
  b.x+=ux*cushion.d;b.y+=uy*cushion.d;b.roll=((b.roll??0)+cushion.d/R)%(Math.PI*2);
  if(cushion.hitX){b.x=Math.max(R,Math.min(W-R,b.x));b.vx*=-.82;rail=true;}
  if(cushion.hitY){b.y=Math.max(R,Math.min(H-R,b.y));b.vy*=-.82;rail=true;}
  // Repair grazing misses at an open jaw without allowing a ball to escape.
  if(b.x<0||b.x>W){b.x=Math.max(0,Math.min(W,b.x));b.vx*=-.82;rail=true;}
  if(b.y<0||b.y>H){b.y=Math.max(0,Math.min(H,b.y));b.vy*=-.82;rail=true;}
  if(rail&&m.first!==null&&(b.id!==0||!m.breaking))m.rail.add(b.id);
  const v=Math.hypot(b.vx,b.vy),f=Math.max(0,v-105*dt)/Math.max(v,.001);b.vx*=f;b.vy*=f;
 }
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
  const a=live[i],b=live[j];if(a.down||b.down)continue;
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=2*R||d<.00001)continue;
  const nx=dx/d,ny=dy/d,over=(2*R-d)/2+.001;a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;
  const rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rel<=0)continue;
  if(m.first===null&&(a.id===0||b.id===0))m.first=a.id===0?b.id:a.id;
  const imp=rel*.97;a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny;
 }
 if(m.balls.every(b=>b.down||Math.hypot(b.vx,b.vy)<2)){for(const b of m.balls)b.vx=b.vy=0;settle(m);}
}

// The computer uses exactly the same game rules and physics as the human.
const distanceToSegment=(x:number,y:number,ax:number,ay:number,bx:number,by:number)=>{
 const dx=bx-ax,dy=by-ay,n=dx*dx+dy*dy;const t=n?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/n)):0;
 return Math.hypot(x-ax-t*dx,y-ay-t*dy);
};
export function computerPlacement(m:Match){
 const g=m.groups[m.player],targets=m.balls.filter(b=>!b.down&&b.id!==0&&(remaining(m)===0?b.id===8:b.id!==8&&(!g||group(b.id)===g)));
 for(const b of targets)for(const p of pockets){
  const d=Math.hypot(p[0]-b.x,p[1]-b.y)||1,dx=(p[0]-b.x)/d,dy=(p[1]-b.y)/d;
  const x=b.x-dx*96,y=b.y-dy*96;
  if(canPlace(m,x,y)&&m.balls.every(o=>o.id===0||o.id===b.id||o.down||distanceToSegment(o.x,o.y,x,y,b.x,b.y)>2*R))return {x,y};
 }
 for(let x=R+10;x<W-R;x+=28)for(let y=R+10;y<H-R;y+=28)if(canPlace(m,x,y))return {x,y};
 return null;
}
export function computerShot(m:Match){
 const c=m.balls[0],g=m.groups[m.player];
 if(m.breaking)return {angle:Math.atan2(H/2-c.y,680-c.x),power:.93,called:-1};
 const legal=m.balls.filter(b=>!b.down&&b.id!==0&&(g&&remaining(m)===0?b.id===8:b.id!==8&&(!g||group(b.id)===g)));
 let best:{angle:number;power:number;called:number;score:number}|null=null;
 for(const b of legal)for(let i=0;i<pockets.length;i++){
  const [px,py]=pockets[i],d=Math.hypot(px-b.x,py-b.y)||1,dx=(px-b.x)/d,dy=(py-b.y)/d,tx=b.x-dx*2*R,ty=b.y-dy*2*R;
  const cd=Math.hypot(tx-c.x,ty-c.y),ax=(tx-c.x)/Math.max(1,cd),ay=(ty-c.y)/Math.max(1,cd),cut=ax*dx+ay*dy;
  if(cut<.20||tx<R||ty<R||tx>W-R||ty>H-R)continue;
  const clear=m.balls.every(o=>o.down||o.id===0||o.id===b.id||(distanceToSegment(o.x,o.y,c.x,c.y,tx,ty)>2*R+.5&&distanceToSegment(o.x,o.y,b.x,b.y,px,py)>2*R+.5));
  if(!clear)continue;const score=(1-cut)*280+cd*.7+d*.8;
  if(!best||score<best.score)best={angle:Math.atan2(ty-c.y,tx-c.x),power:Math.min(.91,Math.max(.28,Math.sqrt(2*105*(cd+d/cut+60))/1500/cut)),called:b.id===8?i:-1,score};
 }
 if(best)return best;
 // If no pot is open, attempt a legal contact. No teleportation or hidden outcome.
 const choices=legal.map(b=>({b,d:Math.hypot(b.x-c.x,b.y-c.y),clear:m.balls.every(o=>o.down||o.id===0||o.id===b.id||distanceToSegment(o.x,o.y,c.x,c.y,b.x,b.y)>2*R)})).sort((a,b)=>Number(b.clear)-Number(a.clear)||a.d-b.d);
 const b=choices[0]?.b;if(!b)return null;
 return {angle:Math.atan2(b.y-c.y,b.x-c.x),power:.55,called:b.id===8?pockets.map((p,i)=>({i,d:Math.hypot(b.x-p[0],b.y-p[1])})).sort((a,b)=>a.d-b.d)[0].i:-1};
}

// Save only well-formed matches; a corrupt or obsolete browser cache is ignored.
export function serializeMatch(m:Match){return JSON.stringify({...m,rail:[...m.rail]});}
export function deserializeMatch(raw:string|null):Match|null{
 if(!raw)return null;
 try{const m=JSON.parse(raw) as Match&{rail:number[]};if(!Array.isArray(m.balls)||m.balls.length!==16||m.balls[0]?.id!==0||new Set(m.balls.map(b=>b.id)).size!==16||m.balls.some(b=>!Number.isInteger(b.id)||b.id<0||b.id>15||typeof b.down!=='boolean'||![b.x,b.y,b.vx,b.vy,b.roll??0].every(Number.isFinite)||b.x<-R||b.x>W+R||b.y<-R||b.y>H+R)||![0,1].includes(m.player)||!['aim','moving','place','end'].includes(m.phase)||!Array.isArray(m.groups)||m.groups.length!==2||m.groups.some(g=>g!==null&&g!=='solid'&&g!=='stripe')||!Array.isArray(m.rail)||!Array.isArray(m.sunk)||!Number.isInteger(m.shots)||m.shots<0||!Number.isInteger(m.called)||m.called<-1||m.called>5||typeof m.breaking!=='boolean')return null;
 return {...m,rail:new Set(m.rail)};}catch{return null;}
}
export function firstContact(m:Match,angle:number){
 const c=m.balls[0],dx=Math.cos(angle),dy=Math.sin(angle);
 const wall=railRay(c.x,c.y,dx,dy,W+H),pot=pocketRay(c.x,c.y,dx,dy,wall.d);
 let d=pot.d,target:Ball|undefined;
 for(const b of m.balls){if(b.id===0||b.down)continue;const bx=b.x-c.x,by=b.y-c.y,along=bx*dx+by*dy,side2=bx*bx+by*by-along*along;if(along<=0||side2>=4*R*R)continue;const t=along-Math.sqrt(Math.max(0,4*R*R-side2));if(t>=0&&t<d){d=t;target=b;}}
 const x=c.x+d*dx,y=c.y+d*dy;
 return {x,y,d,pocket:!target&&pot.index>=0?pot.index:-1,target:target?{x:target.x,y:target.y,dx:(target.x-x)/(2*R),dy:(target.y-y)/(2*R)}:null};
}
