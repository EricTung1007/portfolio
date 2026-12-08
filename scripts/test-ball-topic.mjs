import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
// What is inside the ball: topic rules, the open/close clock, the bowl layout, and the three sculptures.
const dir=mkdtempSync(join(tmpdir(),'ball-topic-test-'));
try{
 const build=async entry=>{const target=join(dir,entry.split('/').pop().replace(/\.ts$/,'.mjs'));execFileSync('./node_modules/.bin/esbuild',[entry,'--bundle','--platform=node','--format=esm','--outfile='+target,'--log-level=error']);return import(pathToFileURL(target).href);};
 const topic=await build('src/ball-topic.ts'),obj=await build('src/topic-objects.ts'),open=await build('src/open-ball.ts');
 const {topicOfPost,topicOfSearch,topicRest,parseTopic,newTopicState,stepTopic,OPEN_SECONDS,CLOSE_SECONDS}=topic;

 // Which article holds which topic. Ouroboros is a project inside Minerva's Den and wins; a novel wins over both; plain articles hold nothing.
 const post=(category,tags=[])=>({category,tags});
 assert.equal(topicOfPost(post('Ouroboros')),'ouroboros');
 assert.equal(topicOfPost(post("Minerva's Den",['Ouroboros','AutoResearch'])),'ouroboros');
 assert.equal(topicOfPost(post("Minerva's Den",['Local AI'])),'minerva');
 assert.equal(topicOfPost(post('Technology',['rag'])),null);
 assert.equal(topicOfPost(post('Product Engineering')),null);
 assert.equal(topicOfPost(post('Novel')),'novel');
 assert.equal(topicOfPost(post("Minerva's Den",['小說'])),'novel');
 assert.equal(topicOfPost(post('Journal',['Novel','Ouroboros'])),'novel');
 // a word inside a title is not a topic: only category and tags are
 assert.equal(topicOfPost(post('Technology',['novelty'])),null,'novelty is not novel');

 // A search names a topic with any whole word of the line; the other words pick the related posts. A leading dash is ignored.
 assert.equal(topicOfSearch('ouroboros'),'ouroboros');assert.equal(topicOfSearch('  Minerva '),'minerva');assert.equal(topicOfSearch('銜尾蛇'),'ouroboros');
 assert.equal(topicOfSearch('ouro'),null);assert.equal(topicOfSearch(''),null);assert.equal(topicOfSearch('ouroboros memory'),'ouroboros');assert.equal(topicOfSearch('linux --minerva'),'minerva');assert.equal(topicOfSearch('minervas den'),null);assert.equal(topicRest('Minerva --docs linux'),'docs linux');assert.equal(topicRest('ouroboros'),'');
 assert.equal(parseTopic('Thinker'),'minerva');assert.equal(parseTopic('quill'),'novel');assert.equal(parseTopic('none'),'off');assert.equal(parseTopic('banana'),null);assert.equal(parseTopic(''),null);

 // The clock. Contents change only at zero openness; a new target interrupts from the value on screen; reduced motion is instant.
 let s=newTopicState(),seen=[];
 for(let t=0;t<OPEN_SECONDS+.1;t+=1/60){s=stepTopic(s,'ouroboros',1/60);}
 assert.equal(s.shown,'ouroboros');assert.equal(s.open,1);
 for(let t=0;t<CLOSE_SECONDS/3;t+=1/60)s=stepTopic(s,'minerva',1/60);
 assert.equal(s.shown,'ouroboros','still the serpent while closing');assert(s.open>0&&s.open<1);
 const mid=s.open;s=stepTopic(s,'ouroboros',1/60);assert(s.open>mid,'changing your mind re-opens from where it is, no jump');
 s=stepTopic(s,'minerva',1/60);
 for(let t=0;t<3;t+=1/60){const before=s;s=stepTopic(s,'minerva',1/60);if(s.shown!==before.shown)assert.equal(s.open,0,'the contents change at zero');seen.push(s.open);}
 assert.equal(s.shown,'minerva');assert.equal(s.open,1);
 assert.equal(CLOSE_SECONDS,OPEN_SECONDS,'normal opening and closing use equal duration');
 // Compare actual progress in both directions at the same elapsed time.
 for(const hz of [30,60,120]){
  let opening={shown:'minerva',open:0,turn:0},closing={shown:'minerva',open:1,turn:0};
  for(let i=0;i<Math.ceil(OPEN_SECONDS*hz)+1;i++){
   opening=stepTopic(opening,'minerva',1/hz);
   closing=stepTopic(closing,null,1/hz);
   assert(Math.abs(opening.open+closing.open-1)<1e-9,'normal opening and closing have symmetric travel at '+hz+' Hz');
  }
  assert.equal(opening.open,1);assert.equal(closing.open,0);
 }
 const fast=stepTopic({shown:'minerva',open:1,turn:1},null,.2,{fast:true});assert(fast.open<.55&&fast.open>0,'a scene closes the ball fast');
 assert.deepEqual(stepTopic(newTopicState(),'novel',.001,{instant:true}),{shown:'novel',open:1,turn:0});
 assert.equal(stepTopic({shown:'novel',open:.4,turn:2},null,.001,{instant:true}).open,0);
 // The level: ajar behind text, wide open on a stage. It settles there, from wherever the bowls are, and never jumps.
 {let l=newTopicState();for(let t=0;t<3;t+=1/60)l=stepTopic(l,'minerva',1/60,{level:.42});assert(Math.abs(l.open-.42)<1e-9,'settles ajar');const a=l.open;l=stepTopic(l,'minerva',1/60,{level:1});assert(l.open>a&&l.open-a<.02,'a stage opens it further from where it is');for(let t=0;t<3;t+=1/60)l=stepTopic(l,'minerva',1/60,{level:1});assert.equal(l.open,1);for(let t=0;t<3;t+=1/60)l=stepTopic(l,'minerva',1/60,{level:.42});assert(Math.abs(l.open-.42)<1e-9,'and back to ajar');assert.equal(stepTopic(newTopicState(),'minerva',.001,{instant:true,level:.42}).open,.42);}
 assert.equal(stepTopic({shown:'novel',open:.4,turn:2},'novel',.01).turn,2,'turning is kept across opening and closing');

 // The bowls: never larger than the closed ball, never off the canvas, vertical only when the width really lacks room.
 const {bowlLayout,makeBowls,keepForBowl,castShell,newShellHit,shellGlyph,bowlMouthNormal,bowlSwing}=open;
 const geom=await build('src/ball-geometry.ts');
 const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
 const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 // A fixed material point on the seam remains on the seam at every orientation.
 // The previous screen-axis test failed as soon as the shell rolled by 90°.
 for(const axis of [[1,0,0],[0,1,0],[0,0,1],[Math.SQRT1_2,Math.SQRT1_2,0]])for(const angle of [0,.4,Math.PI/2,Math.PI,5]){
  const q=geom.rotation(...axis,angle),n=geom.shellSeamNormal(q);
  const point=geom.forwardRotate(q,0,.6,.8);near(geom.shellSeamDistance(q,...point.slice(0,3)),0);
  near(geom.shellSeamDistance(q,...geom.forwardRotate(q,.5,0,Math.sqrt(.75)).slice(0,3)),.5);
  for(const vertical of [false,true]){const aligned=geom.seamPresentationPose(q,vertical),m=geom.shellSeamNormal(aligned);near(Math.abs(m[vertical?1:0]),1);near(m[2],0);assert(Math.abs(dot(q,aligned))>=Math.SQRT1_2-1e-8);}
  const layout=bowlLayout(390,740,185,1,q),halves=makeBowls(layout,q);
  for(const h of halves){near(h.ux,n[0]*h.sd*layout.spread/layout.radius);near(h.uy,n[1]*h.sd*layout.spread/layout.radius);near(h.uz,n[2]*h.sd*layout.spread/layout.radius);const seam=geom.forwardRotate(h.wq,0,0,1),local=geom.inverseRotate(h.wq,...seam.slice(0,3));near(local[0],0);assert.equal(keepForBowl(layout,h,q)(.2,0,.9),h.sd<0);}
 }
 const hit=newShellHit(),closedLayout={radius:100,vertical:false,spread:0,swing:0,reachX:0,reachY:0};
 for(const q of [geom.identity,geom.rotation(0,0,1,Math.PI/2),geom.rotation(0,1,0,Math.PI/2),geom.rotation(1,0,0,.8)]){
  const halves=makeBowls(closedLayout,q);
  for(const [x,y] of [[.25,.3],[-.5,.2],[0,0],[.6,-.1]]){
   assert(castShell(halves,x,y,hit));near(hit.z,Math.sqrt(1-x*x-y*y));assert.equal(hit.kind,1);near(hit.side,Math.abs(geom.shellSeamDistance(q,x,y,hit.z)));assert.equal(shellGlyph(hit,0,1,false).accent,hit.side<.05||hit.oz<-.875);
  }
  assert(!castShell(halves,1.2,1.2,hit));
 }
 // Rotate the entire cut plane, including its rim, by 90 degrees.
 assert.equal(geom.prefersVerticalOpening(390,740),true,'portrait opens vertically regardless of square canvas');
 assert.equal(geom.prefersVerticalOpening(740,390),false,'landscape opens horizontally');
 const mobile=geom.seamPresentationPose(geom.identity,geom.prefersVerticalOpening(390,740));
 const tall=bowlLayout(384,576,188,1,mobile);assert.equal(tall.vertical,true);assert(tall.spread>0);assert(tall.radius+tall.spread<=576/2);
 // The opening must reveal both concave bowls from the camera, irrespective
 // of the original material roll. Test the rendered inner surface, not just
 // the seam direction or the slider state.
 for(const vertical of [false,true])for(const angle of [0,.7,Math.PI/2,Math.PI,4.8]){
  const q=geom.seamPresentationPose(geom.rotation(Math.SQRT1_2,0,Math.SQRT1_2,angle),vertical);
  const layout={radius:100,vertical,spread:125,swing:0,reachX:vertical?0:125,reachY:vertical?125:0};
  let previous=[-1,-1];
  for(const p of [0,.2,.4,.6,.8,1]){
   const halves=makeBowls({...layout,swing:bowlSwing(p)},q);
   halves.forEach((h,i)=>{const mouth=bowlMouthNormal(h);near(Math.hypot(...mouth),1);assert(mouth[2]>=previous[i]-1e-8,'mouth turns monotonically toward viewer');previous[i]=mouth[2];
    if(p===0)near(Math.abs(mouth[2]),0);
    if(p===1){near(mouth[2],.43);assert(castShell(halves,h.ux,h.uy,hit));assert.equal(hit.kind,2,'camera sees the inside at the center of each bowl');assert.equal(hit.bh,i);}
   });
  }
 }
 for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI]){const q=geom.rotation(0,0,1,angle),halves=makeBowls({...closedLayout,swing:bowlSwing(1)},q);for(const h of halves)near(bowlMouthNormal(h)[2],.43);}
 const rotated=geom.rotation(0,0,1,Math.PI/2);near(geom.shellSeamDistance(rotated,.5,0,Math.sqrt(.75)),0);near(geom.shellSeamDistance(rotated,0,.5,Math.sqrt(.75)),.5);
 for(const [w,h,R] of [[1200,760,311],[384,403,188],[814,760,365],[838,138,66],[300,900,140],[1920,1080,365]]){
  const closed=bowlLayout(w,h,R,0);assert.equal(closed.radius,R);assert.equal(closed.spread,0);
  const full=bowlLayout(w,h,R,1);
  assert(full.radius<=R+1e-9&&full.radius>=R*.3-1e-9,w+'x'+h+' radius '+full.radius);
  // the 42's opening: each bowl sits 1.12 radii from the centre, so the two bowls never overlap, on every screen
  // (a vertical opening is the phone reference instead: .66 radii; every opening tilts the bowl until its mouth faces the visitor by .43)
  const gapK=full.vertical?.66:1.12;
  assert(Math.abs(full.spread-gapK*full.radius)<1e-6||full.radius<=R*.3+1e-9,w+'x'+h+' gap '+full.spread/full.radius);
  assert(Math.abs(full.swing-Math.asin(.43))<1e-9,w+'x'+h+' swing '+full.swing);
  const reach=full.vertical?full.radius+full.spread:full.radius+full.spread;
  assert(reach<=(full.vertical?h/2:w/2)+1,w+'x'+h+': both bowls stay on the canvas ('+reach+')');
  let last=0;for(let k=0;k<=20;k++){const l=bowlLayout(w,h,R,k/20);assert(l.spread>=last-1e-9,'spread grows monotonically');last=l.spread;}
 }
 assert.equal(bowlLayout(300,900,140,1).vertical,true,'a tall narrow canvas splits top and bottom');
 assert.equal(bowlLayout(1200,760,311,1).vertical,false,'a wide canvas splits left and right');

 // Sculptures: each is solid where its body is, empty far away, and shades to a glyph.
 const {sculptures,march,marched,prepareSculpture,sculptureFor}=obj;
 const shade={glyph:' ',accent:false,alpha:1};
 for(const [name,s] of Object.entries(sculptures)){
  assert.equal(s.topic,name==='minerva'?'minerva':name);
  assert(s.distance(3,3,3)>.9,name+' is empty far away');
  let hits=0;const glyphs=new Set();
  for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
   if(march(s,i*.05*1.1,j*.05*1.1,3,0,0,-1)){hits++;assert(marched.t>0&&Number.isFinite(marched.t));assert(Math.abs(Math.hypot(marched.nx,marched.ny,marched.nz)-1)<.01,'unit normal');
    s.shade(marched.x,marched.y,marched.z,marched.nx,marched.ny,marched.nz,.5,0,shade);assert(shade.glyph.length===1&&shade.glyph!==' ',name+' shades to a glyph');glyphs.add(shade.glyph);}
  }
  assert(hits>80,name+' fills a fair part of the view ('+hits+')');assert(glyphs.size>=3,name+' uses several glyphs ('+[...glyphs].join('')+')');
  assert(s.start&&Number.isFinite(s.start.tilt));
 }
 // the Thinker is baked in slices and then answers like the exact field
 assert.equal(sculptureFor('minerva'),null,'not ready before the bake');
 let guard=0;while(!prepareSculpture('minerva',4)&&guard++<5000);
 const baked=sculptureFor('minerva');assert(baked,'the bake finishes');
 let worst=0;for(let i=0;i<400;i++){const x=Math.sin(i*1.3)*.9,y=Math.cos(i*2.1)*.9,z=Math.sin(i*.7)*.5,a=baked.distance(x,y,z),b=sculptures.minerva.distance(x,y,z);if(Math.abs(b)<.4)worst=Math.max(worst,Math.abs(a-b));}
 assert(worst<.03,'the baked field stays within 3 cm of the exact one near the surface ('+worst.toFixed(3)+')');
 assert(sculptureFor('ouroboros')&&sculptureFor('novel'),'analytic sculptures need no bake');
 // the Ouroboros' pulse is alive (it depends on the clock); the Thinker stands alone
 const {projectResearchSculpture,researchSparks}=await build('src/research-sculpture.ts');
 const sculptureFront=projectResearchSculpture(baked,geom.identity,180,3,5,.68),sculptureSide=projectResearchSculpture(baked,geom.rotation(0,1,0,Math.PI/2),180,3,5,.68);
 for(const frame of [sculptureFront,sculptureSide]){assert(frame.length>150,'gallery renders actual 3D sculpture cells');assert(frame.every(c=>Number.isFinite(c.z)&&Math.abs(c.z)<=.72),'finite model depths');assert(new Set(frame.map(c=>c.z.toFixed(3))).size>30,'real depth variation');assert(frame.some(c=>c.accent)&&frame.some(c=>!c.accent),'figure and stone are both present');}
 assert.notDeepEqual(sculptureFront.map(c=>[c.x,c.y,c.z]),sculptureSide.map(c=>[c.x,c.y,c.z]),'rotating changes the real projected sculpture');
 assert(projectResearchSculpture(baked,geom.identity,180,3,5,.94).length>sculptureFront.length,'focus enlarges the same model');
 // nothing floats around the statue: no sparks, on the page or in the gallery
 assert.equal(sculptures.minerva.sparks,undefined);assert.deepEqual(researchSparks(baked,geom.identity,180,.68,1),[]);
 console.log('PASS ball topics: rules, open/close clock, bowl layout, three sculptures, baked field');
}finally{rmSync(dir,{recursive:true,force:true});}
