import {chromium} from 'playwright';
const base='http://127.0.0.1:4173/portfolio/';
const b=await chromium.launch();
const SEL=['.site-header','.brand','.portrait','h1','.persistent-ball','.footer-prompt','.site-footer','main','.cursor-trace'];
const rec=`(sels)=>{window.__rec=[];let on=true;const t0=performance.now();(function f(){if(!on)return;const fr={t:performance.now()-t0,bg:getComputedStyle(document.body).backgroundColor,ink:getComputedStyle(document.body).color,els:{}};for(const s of sels){const e=document.querySelector(s);if(!e){fr.els[s]=null;continue}const r=e.getBoundingClientRect(),cs=getComputedStyle(e);fr.els[s]=[r.left,r.top,r.width,r.height,cs.opacity,cs.color,cs.backgroundColor,e.textContent.slice(0,40)]}window.__rec.push(fr);requestAnimationFrame(f)})();window.__stop=()=>{on=false;return window.__rec}}`;
async function run(name,url,vp,act,dur=1200,opts={}){
 const p=await b.newPage({viewport:vp,reducedMotion:'no-preference',...opts});
 await p.goto(url);await p.waitForTimeout(4500);
 await p.evaluate(`(${rec})(${JSON.stringify(SEL)})`);
 await act(p);await p.waitForTimeout(dur);
 const r=await p.evaluate('window.__stop()');await p.close();
 const out=[];
 // color steps
 const bgs=r.map(f=>f.bg);const changes=bgs.filter((c,i)=>i&&c!==bgs[i-1]).length;
 out.push(`${name}: frames=${r.length} bodyBgChanges=${changes}`);
 for(const s of SEL){let jump=0,maxd=0,nulls=0,textChanges=0,opJ=0,colorChanges=0;
  for(let i=1;i<r.length;i++){const a=r[i-1].els[s],c=r[i].els[s];if(!a||!c){if(!a!==!c)nulls++;continue}
   const d=Math.max(Math.abs(a[0]-c[0]),Math.abs(a[1]-c[1]),Math.abs(a[2]-c[2]),Math.abs(a[3]-c[3]));maxd=Math.max(maxd,d);
   if(a[7]!==c[7])textChanges++;opJ=Math.max(opJ,Math.abs(a[4]-c[4]));if(a[5]!==c[5]||a[6]!==c[6])colorChanges++}
  if(maxd>0.5||nulls||textChanges||opJ>0||colorChanges)out.push(`   ${s}: maxMove=${maxd.toFixed(1)} appear/disappear=${nulls} textChg=${textChanges} maxOpacityStep=${opJ.toFixed(2)} colorFrames=${colorChanges}`)}
 console.log(out.join('\n'));
}
const D={width:1440,height:900};
const M={width:390,height:844};
for(const hash of ['','#/ai']){
 await run('resize desktop->phone portrait '+(hash||'home'),base+hash,D,p=>p.setViewportSize(M),900);
 await run('rotate phone portrait->landscape '+(hash||'home'),base+hash,M,p=>p.setViewportSize({width:844,height:390}),900,{isMobile:true,hasTouch:true});
 await run('rotate phone landscape->portrait '+(hash||'home'),base+hash,{width:844,height:390},p=>p.setViewportSize(M),900,{isMobile:true,hasTouch:true});
}
await b.close();
