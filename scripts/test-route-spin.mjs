// The ball's page-change turn is a function of the clock, not of frame luck. Whatever the frame rate it must
// swing (a soft start, a quick middle, a long settle), keep its speed where one page hands over to the next,
// never turn back or leap, and land on a whole turn.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
try{
 for(const [name,viewport,mobile,throttle] of [['desktop',{width:1280,height:800},false,1],['desktop, slow CPU',{width:1280,height:800},false,4],['phone',{width:390,height:740},true,2]]){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
  await context.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  const page=await context.newPage();
  await page.goto(base);
  await page.waitForFunction(()=>!document.documentElement.dataset.boot&&document.querySelectorAll('.build-agent-cursor').length===4&&document.querySelector('.persistent-ball canvas')?.dataset.q,null,{timeout:30000});
  if(throttle>1)await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:throttle});
  await page.evaluate(()=>{
   // One sample per ball frame: the ball draws first, then this runs in the same frame, so the stamp is the frame's own.
   window.__spin=[];const c=document.querySelector('.persistent-ball canvas');
   const loop=t=>{const on=document.documentElement.dataset.routeTransition,v=Number(c.dataset.routeSpin),last=window.__spin[window.__spin.length-1];if(on&&(!last||last[1]!==v))window.__spin.push([t,v,on]);requestAnimationFrame(loop);};requestAnimationFrame(loop);
  });
  // A hop to the next page and a jump across the site (a harder swing).
  for(const hash of ['#/weekly','#/portfolio','#/chat','#/weekly']){
   await page.evaluate(h=>{window.__spin.length=0;location.hash=h;},hash);
   await page.waitForFunction(()=>window.__spin.length>3&&!document.documentElement.dataset.routeTransition,null,{timeout:30000});
   // The turn is relative to where the ball stood (a whole number of turns from earlier page changes).
   const raw=await page.evaluate(()=>window.__spin),from=Math.round(raw[0][1]);
   const s=raw.map(([t,v,on])=>[t,v-from,on]),sign=s[s.length-1][1]>=0?1:-1;
   for(const x of s)x[1]*=sign;
   const tag=name+' '+hash+': ';
   assert(Math.abs(s[s.length-1][1]-1)<.02,tag+'ends one whole turn on ('+s[s.length-1][1].toFixed(3)+')');
   const t0=s[0][0],T=s[s.length-1][0]-t0;
   const at=t=>{if(t<=s[0][0])return 0;for(let i=1;i<s.length;i++)if(s[i][0]>=t){const a=s[i-1],b=s[i];return a[1]+(b[1]-a[1])*(t-a[0])/Math.max(1e-6,b[0]-a[0]);}return 1;};
   const W=Math.max(90,T*.07),speed=t=>(at(t+W/2)-at(t-W/2))/W*1000; // turns per second, windowed
   const grid=Array.from({length:40},(_,i)=>t0+T*(.04+.92*i/39)),v=grid.map(speed),peak=Math.max(...v),mean=1/(T/1000);
   for(let i=1;i<s.length;i++){const d=s[i][1]-s[i-1][1],dt=s[i][0]-s[i-1][0];
    assert(d>=-1e-6,tag+'never turns back at frame '+i);
    assert(d<=peak*1.3*dt/1000+.012,tag+'no leap at frame '+i+': '+d.toFixed(4)+' in '+dt.toFixed(0)+' ms');}
   // Not one flat speed: it swings. A flat run with short ramps peaks at about 1.15x the mean; this one well above.
   assert(peak>=mean*1.35,tag+'speed swings (peak '+peak.toFixed(2)+', mean '+mean.toFixed(2)+' turns/s)');
   assert(speed(t0+T*.05)<peak*.55&&speed(t0+T*.97)<peak*.45,tag+'soft start and long settle');
   // The page hands over without a stop or a restart: speed just before and after the change agrees.
   const flip=s.findIndex(x=>x[2]==='in');
   if(flip>0){const tf=(s[flip-1][0]+s[flip][0])/2,before=speed(tf-W*.6),after=speed(tf+W*.6);assert(Math.abs(after-before)<=.35*Math.max(before,after)+.05,tag+'speed holds across the handover ('+before.toFixed(2)+' to '+after.toFixed(2)+' turns/s)');}
  }
  await context.close();
 }
 console.log('PASS page-change turn is clock-driven: soft start, swing, long settle, no stop at the handover, whole turn');
}finally{await browser.close();}
