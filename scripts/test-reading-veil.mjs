// Body copy over the ball: the letters are cut out, and the space between two lines is quieted too.
// Before the veil, the strip between two lines showed the ball at full strength and read as noise.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
try{
 for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(t=>{localStorage.setItem('eric_terminal_theme',t);localStorage.setItem('eric_boot_seen','1');},theme);
  await page.goto(base+'#/writing/minervas-den-architecture');
  await page.waitForFunction(()=>Number(document.querySelector('.persistent-ball')?.dataset.maskRects)>10,null,{timeout:20000});
  await page.waitForTimeout(2500);
  const info=await page.evaluate(()=>{
   const node=document.querySelector('.persistent-ball'),canvas=node.querySelector('canvas'),box=canvas.getBoundingClientRect(),k=canvas.width/box.width;
   const ctx=canvas.getContext('2d');
   // Mean alpha (0..1) of a screen rectangle on the displayed ball.
   const alpha=(l,t,w,h)=>{const x=Math.max(0,Math.round((l-box.left)*k)),y=Math.max(0,Math.round((t-box.top)*k)),W=Math.min(canvas.width-x,Math.round(w*k)),H=Math.min(canvas.height-y,Math.round(h*k));if(W<=0||H<=0)return null;const d=ctx.getImageData(x,y,W,H).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return s/(255*(d.length/4));};
   const gaps=[],outside=[];
   for(const p of document.querySelectorAll('main.reading p')){
    const range=document.createRange();range.selectNodeContents(p);
    const rows=[];for(const r of range.getClientRects()){if(r.width<20)continue;const row=rows.find(o=>Math.abs(o.top-r.top)<4);if(row){row.left=Math.min(row.left,r.left);row.right=Math.max(row.right,r.right);}else rows.push({top:r.top,bottom:r.bottom,left:r.left,right:r.right});}
    rows.sort((a,b)=>a.top-b.top);
    const col=p.getBoundingClientRect();
    for(let i=0;i+1<rows.length;i++){
     const a=rows[i],b=rows[i+1],top=a.bottom+1,h=b.top-a.bottom-2;if(h<2||top<80||top>innerHeight-120)continue;
     const l=Math.max(a.left,b.left)+30,w=Math.min(a.right,b.right)-l-30;if(w<60)continue;
     const inGap=alpha(l,top,w,h),free=alpha(col.left-110,top,90,h);
     if(inGap!==null&&free!==null&&free>.03){gaps.push(inGap);outside.push(free);}
    }
   }
   return {veils:Number(node.dataset.maskVeils),rects:Number(node.dataset.maskRects),gaps,outside};
  });
  assert(info.veils>0,theme+': page copy gets a veil ('+info.veils+')');
  assert(info.gaps.length>=2,theme+': found paragraph gaps over the ball ('+info.gaps.length+')');
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,ratio=mean(info.gaps)/mean(info.outside);
  // Untouched ball beside the column is the control. Without the veil this ratio is about 0.2; with it, about 0.06.
  assert(ratio<.12,theme+': the strip between two lines is quieter than the free ball ('+ratio.toFixed(2)+')');
  // Quieter, not gone: the ball is still there between the lines.
  assert(mean(info.gaps)>0,theme+': the ball stays visible between lines');
  assert.deepEqual(errors,[],theme+': page errors');
  console.log('PASS '+theme+': '+info.veils+' veils, between-line strength '+ratio.toFixed(2)+' of free ball');
  await page.close();
 }
}finally{await browser.close();}
