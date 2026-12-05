export const repairAgents=['profile','eng','care','research'] as const;
export type RepairAgent=typeof repairAgents[number];
export type RepairBody={x:number;y:number;w:number;h:number;x0:number;y0:number;angle?:number;agent:RepairAgent;priority?:number};
type Point={x:number;y:number};
export type RepairPhase='seek'|'drag'|'drop'|'merge'|'done';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const p=clamp(x);return p*p*(3-2*p);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:Point,b:Point,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
// Each cursor splits into up to three hands. A hand runs short relay trips:
// glide to a cluster, carry it home on an arc, hand over to the next trip. Hands
// of one cursor overlap in time, so the screen shows four crews at work, not a queue.
const hands=3,slots=4,trip=380,stagger=70,merge=150,pickShare=.24;
type Member<T>={p:T;x:number;y:number;a:number};
type Trip<T>={members:Member<T>[];from:Point;pick:Point;drop:Point;start:number};
const center=(p:RepairBody,x:number,y:number)=>({x:x+p.w*.5,y:y+p.h*.5});
export function planRepair<T extends RepairBody>(pieces:T[],camera:number,viewport:number,width:number){
 const crews=repairAgents.map((agent,i)=>{
  const owned=pieces.filter(p=>p.agent===agent),core=owned.filter(p=>p.priority!==undefined).sort((a,b)=>a.priority!-b.priority!),ordinary=owned.filter(p=>p.priority===undefined).sort((a,b)=>Math.abs(a.y-camera-viewport*.5)-Math.abs(b.y-camera-viewport*.5));
  const target=Math.max(core.length,hands*slots),clusters=Math.min(ordinary.length,Math.max(0,target-core.length)),size=clusters?Math.ceil(ordinary.length/clusters):1;
  const groups:T[][]=core.map(p=>[p]);
  for(let j=0;j<ordinary.length;j+=size)groups.push(ordinary.slice(j,j+size));
  const count=Math.max(1,Math.min(hands,groups.length)),home:Point={x:width*(i+1)/(repairAgents.length+1),y:camera+viewport*.42};
  const lanes:Trip<T>[][]=Array.from({length:count},()=>[]),at=Array<Point>(count).fill(home);
  groups.forEach((g,n)=>{
   const k=n%count,members=g.map(p=>({p,x:p.x,y:p.y,a:p.angle??0})),lead=members[0],slot=Math.floor(n/count);
   const pick=center(lead.p,lead.x,lead.y),drop=center(lead.p,lead.p.x0,lead.p.y0);
   lanes[k].push({members,from:at[k],pick,drop,start:k*stagger+slot*trip});at[k]=drop;
  });
  const end=lanes.map(l=>l.length?l[l.length-1].start+trip:0);
  return {agent,lanes,end,home:at[0]};
 });
 const finish=Math.max(1,...crews.flatMap(c=>c.end)),total=finish+merge;
 return {total,step(time:number){
  const t=Math.max(0,time),cursors:{agent:RepairAgent;point:Point;phase:RepairPhase;count:number;hands:number;members?:T[]}[]=[],extra:{agent:RepairAgent;hand:number;point:Point;phase:RepairPhase;count:number;members?:T[]}[]=[];
  let restored=0;
  for(const crew of crews){
   let active=0;
   crew.lanes.forEach((lane,k)=>{
    let point=lane[0]?.from??crew.home,phase:RepairPhase='seek',count=0,members:T[]|undefined;
    lane.forEach((tr,n)=>{
     const local=(t-tr.start)/trip;
     if(local<0){for(const m of tr.members){m.p.x=m.x;m.p.y=m.y;m.p.angle=m.a;}return;}
     if(local>=1){for(const m of tr.members){m.p.x=m.p.x0;m.p.y=m.p.y0;m.p.angle=0;}restored+=tr.members.length;
      if(n===lane.length-1){const m=ease((t-crew.end[k])/merge);point=k?lerp(tr.drop,crew.lanes[0].length?crew.lanes[0][crew.lanes[0].length-1].drop:crew.home,m):tr.drop;phase=k&&m<1?'merge':'done';}
      return;}
     active++;
     if(local<pickShare){point=lerp(tr.from,tr.pick,ease(local/pickShare));phase='seek';count=0;for(const m of tr.members){m.p.x=m.x;m.p.y=m.y;m.p.angle=m.a;}return;}
     const carry=(local-pickShare)/(1-pickShare),dx=tr.drop.x-tr.pick.x,dy=tr.drop.y-tr.pick.y,dist=Math.hypot(dx,dy)||1,bow=Math.min(46,dist*.14)*(k%2?-1:1),nx=-dy/dist,ny=dx/dist,cascade=.3;
     members=tr.members.map(m=>m.p);count=tr.members.length;
     tr.members.forEach((m,i)=>{
      const u=ease((carry-i*cascade/Math.max(1,tr.members.length))/(1-cascade)),arc=Math.sin(Math.PI*u)*bow;
      m.p.x=mix(m.x,m.p.x0,u)+nx*arc;m.p.y=mix(m.y,m.p.y0,u)+ny*arc;
      const wrapped=m.a-Math.round(m.a/(Math.PI*2))*Math.PI*2;m.p.angle=wrapped*(1-u);
      if(i===0)point=center(m.p,m.p.x,m.p.y);
     });
     phase=carry<.82?'drag':'drop';
    });
    if(lane.length===0)phase='done';
    if(k===0)cursors.push({agent:crew.agent,point,phase,count,hands:0,members});
    else extra.push({agent:crew.agent,hand:k,point,phase,count,members});
   });
   const lead=cursors[cursors.length-1];lead.hands=active;
  }
  return {cursors,hands:extra,restored,done:t>=total};
 }};
}
