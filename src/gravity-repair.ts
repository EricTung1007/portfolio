export const repairAgents=['profile','eng','care','research'] as const;
export type RepairAgent=typeof repairAgents[number];
export type RepairBody={x:number;y:number;w:number;h:number;x0:number;y0:number;angle?:number;agent:RepairAgent;priority?:number};
type Point={x:number;y:number};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const p=clamp(x);return p*p*(3-2*p);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:Point,b:Point,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
const duration=820;
export function planRepair<T extends RepairBody>(pieces:T[],camera:number,viewport:number,width:number){
 const tracks=repairAgents.map((agent,i)=>{
  const owned=pieces.filter(p=>p.agent===agent),core=owned.filter(p=>p.priority!==undefined).sort((a,b)=>a.priority!-b.priority!),ordinary=owned.filter(p=>p.priority===undefined).sort((a,b)=>Math.abs(a.y-camera-viewport*.5)-Math.abs(b.y-camera-viewport*.5));
  const size=Math.max(1,Math.ceil(ordinary.length/5)),groups=[],batches=core.map(p=>[p]);
  for(let j=0;j<ordinary.length;j+=size)batches.push(ordinary.slice(j,j+size));
  let previous:Point={x:width*(i+1)/(repairAgents.length+1),y:camera+viewport*.42};
  for(const batch of batches){
   const members=batch.map(p=>({p,x:p.x,y:p.y,a:p.angle??0}));
   const lead=members[0],pick={x:lead.x+lead.p.w*.5,y:lead.y+lead.p.h*.5},drop={x:lead.p.x0+lead.p.w*.5,y:lead.p.y0+lead.p.h*.5};
   groups.push({members,previous,pick,drop});previous=drop;
  }
  return {agent,groups};
 });
 const total=Math.max(1,...tracks.map(t=>t.groups.length))*duration;
 return {total,step(time:number){
  const cursors=tracks.map(track=>{
   const index=Math.floor(Math.max(0,time)/duration),group=track.groups[index],local=(time-index*duration)/duration;
   for(let i=0;i<Math.min(index,track.groups.length);i++)for(const m of track.groups[i].members){m.p.x=m.p.x0;m.p.y=m.p.y0;m.p.angle=0;}
   if(!group)return {agent:track.agent,point:track.groups[track.groups.length-1]?.drop??{x:0,y:0},phase:'done' as const,count:0};
   const {members,previous,pick,drop}=group;
   if(local<.24)return {agent:track.agent,point:lerp(previous,pick,ease(local/.24)),phase:'seek' as const,count:0};
   const travel=ease((local-.24)/.58),settle=ease((local-.63)/.37),point=lerp(pick,drop,travel);
   for(const m of members){
    m.p.x=mix(m.x+point.x-pick.x,m.p.x0,settle);m.p.y=mix(m.y+point.y-pick.y,m.p.y0,settle);
    const angle=m.a-Math.round(m.a/(Math.PI*2))*Math.PI*2;m.p.angle=angle*(1-ease((local-.24)/.76));
   }
   const lead=members[0].p;
   return {agent:track.agent,point:{x:lead.x+lead.w*.5,y:lead.y+lead.h*.5},phase:local<.82?'drag' as const:'drop' as const,count:members.length,members:members.map(m=>m.p)};
  });
  const restored=tracks.reduce((n,t)=>n+t.groups.slice(0,Math.floor(Math.max(0,time)/duration)).reduce((sum,g)=>sum+g.members.length,0),0);
  return {cursors,restored,done:time>=total};
 }};
}
