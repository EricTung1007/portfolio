
import {gravityLabel,type GravityMode} from './gravity-mode.js';
export const machineScenes=['pong','pendulum','minerva','ouroboros'] as const;
export type MachineScene=typeof machineScenes[number];
export const isMachineScene=(s:string):s is MachineScene=>(machineScenes as readonly string[]).includes(s);
export const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease=(t:number)=>{const x=clamp(t);return x*x*(3-2*x);};
export const COURT={w:1000,h:600,paddle:110,r:17,left:28,right:972};
export type Pong={x:number;y:number;vx:number;vy:number;left:number;right:number;score:[number,number];spin:number;wait:number;hit:number};
export function newPong():Pong{return {x:500,y:300,vx:380,vy:125,left:300,right:300,score:[0,0],spin:0,wait:.6,hit:0};}
export function movePaddle(p:Pong,side:'left'|'right',y:number){p[side]=clamp(y,COURT.paddle/2,COURT.h-COURT.paddle/2);}
export function pongStep(p:Pong,dt:number,two:boolean,leftTarget:number,rightTarget:number){
 const {w,h,paddle,r,left,right}=COURT;
 const oldL=p.left,oldR=p.right;
 movePaddle(p,'left',p.left+clamp(leftTarget-p.left,-750*dt,750*dt));
 const target=two?rightTarget:p.vx>0?p.y:300;
 movePaddle(p,'right',p.right+clamp(target-p.right,-365*dt,365*dt));
 p.hit=Math.max(0,p.hit-dt);
 if(p.wait>0){p.wait-=dt;return;}
 const ox=p.x;p.vy=clamp(p.vy+p.spin*dt*16,-850,850);p.spin*=Math.exp(-dt*.25);
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 if(p.y<r){p.y=2*r-p.y;p.vy=Math.abs(p.vy);p.hit=.12;}
 if(p.y>h-r){p.y=2*(h-r)-p.y;p.vy=-Math.abs(p.vy);p.hit=.12;}
 const l=p.vx<0&&ox>=left+r&&p.x<=left+r&&Math.abs(p.y-p.left)<=paddle/2+r;
 const rr=p.vx>0&&ox<=right-r&&p.x>=right-r&&Math.abs(p.y-p.right)<=paddle/2+r;
 if(l||rr){const center=l?p.left:p.right,vel=(center-(l?oldL:oldR))/Math.max(dt,.0001);
  const angle=clamp((p.y-center)/(paddle/2),-1,1)*1.05;
  const speed=Math.min(900,Math.hypot(p.vx,p.vy)*1.06);
  p.x=l?left+r:right-r;p.vx=(l?1:-1)*Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed+clamp(vel*.16,-120,120);p.spin=clamp(vel*.01,-7,7);p.hit=.18;
 }
 if(p.x<-r||p.x>w+r){const side=p.x<0?1:0;p.score[side]++;p.x=w/2;p.y=h/2;p.vx=side===0?-380:380;p.vy=(p.score[0]+p.score[1])%2?150:-150;p.spin=0;p.wait=.65;}
}
export type Pendulum={angle:number;omega:number;length:number;gravity:GravityMode;held:boolean};
export const newPendulum=(gravity:GravityMode='earth'):Pendulum=>({angle:gravity==='reverse'?2.35:.8,omega:0,length:1,gravity,held:false});
export const signedG=(mode:GravityMode)=>Number(gravityLabel[mode]);
export function pendulumStep(p:Pendulum,dt:number){if(p.held)return;p.omega-=signedG(p.gravity)/p.length*Math.sin(p.angle)*dt;p.angle+=p.omega*dt;if(Math.abs(p.angle)>Math.PI*2)p.angle%=Math.PI*2;}
export function energy(p:Pendulum){const g=signedG(p.gravity);const kinetic=.5*(p.length*p.omega)**2,potential=Math.abs(g)*p.length-g*p.length*Math.cos(p.angle);return {kinetic,potential,total:kinetic+potential};}
export const stages=['PLAN','RETRIEVE','TOOLS','CONTEXT','INFER','VERIFY','OUTPUT'] as const;
export type Packet={id:number;stage:number;age:number;route:number;attempt:number};
export type Minerva={clock:number;next:number;issued:number;completed:number;retried:number;packets:Packet[]};
export const newMinerva=():Minerva=>({clock:0,next:0,issued:0,completed:0,retried:0,packets:[]});
export function minervaStep(m:Minerva,dt:number){m.clock+=dt;m.next-=dt;
 if(m.next<=0&&m.packets.length<72){m.next+=.14;const id=m.issued++;m.packets.push({id,stage:0,age:0,route:id%4,attempt:0});}
 for(const p of m.packets){p.age+=dt;const duration=.38+(p.id%7)*.047+(p.stage===4?.42:0);if(p.age>=duration){p.age-=duration;if(p.stage===5&&p.id%5===0&&p.attempt===0){p.stage=1;p.attempt++;m.retried++;}else if(++p.stage>=stages.length)m.completed++;}}
 m.packets=m.packets.filter(p=>p.stage<stages.length);
}
export const phases=['HYPOTHESIS','MUTATE','EXPERIMENT','VALIDATE','AUDIT','DECIDE','MEMORY'] as const;
export type Candidate={id:number;lane:number;phase:number;age:number;parent:number;parameter:number;validation:number;holdout:number;accepted:boolean|null;};
export type Ouroboros={clock:number;next:number;issued:number;baseline:number;best:number;accepted:number;rejected:number;records:Candidate[];active:Candidate[];topology:number[]};
export const toyScore=(parameter:number)=>1-(parameter-.63)**2;
export const newOuroboros=():Ouroboros=>({clock:0,next:0,issued:0,baseline:.18,best:toyScore(.18),accepted:0,rejected:0,records:[],active:[],topology:Array.from({length:24},(_,i)=>i%5)});
export function ouroStep(m:Ouroboros,dt:number){m.clock+=dt;m.next-=dt;
 if(m.next<=0&&m.active.length<24){m.next+=.23;const id=m.issued++,parameter=clamp(m.baseline+Math.sin((id+1)*2.399963)*(.25/(1+m.accepted*.12)),-.4,1.4);
 const validation=toyScore(parameter)+Math.sin(id*1.73)*.025,holdout=toyScore(parameter)-.02*Math.cos(id*2.17);
 m.active.push({id,lane:id%24,phase:0,age:0,parent:m.baseline,parameter,validation,holdout,accepted:null});}
 for(const c of m.active){c.age+=dt;const duration=.38+(c.id%5)*.055;if(c.age<duration)continue;c.age-=duration;c.phase++;
  if(c.phase===5){c.accepted=c.validation>m.best+.0005&&c.holdout>m.best+.0005&&toyScore(c.parameter)>m.best;if(c.accepted){m.baseline=c.parameter;m.best=toyScore(c.parameter);m.accepted++;m.topology[c.lane]=(m.topology[c.lane]+1)%7;}else m.rejected++;}
  if(c.phase>=phases.length){m.records.push({...c});if(m.records.length>96)m.records.shift();}
 }
 m.active=m.active.filter(c=>c.phase<phases.length);
}
