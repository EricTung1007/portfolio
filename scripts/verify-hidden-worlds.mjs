import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'hidden-worlds-test-'));
try{
 const build=async entry=>{const target=join(dir,entry.split('/').pop().replace(/\.ts$/,'.mjs'));execFileSync('./node_modules/.bin/esbuild',[entry,'--bundle','--platform=node','--format=esm','--outfile='+target],{stdio:'inherit'});return import(pathToFileURL(target).href);};
 const {scrollRotate,ballStageLight,BALL_BACKGROUND_OPACITY,SCROLL_REVOLUTION}=await build('src/ball-scroll.ts');const initialScrollPose=[.2,.4,.1,Math.sqrt(.79)],turnedScrollPose=scrollRotate(initialScrollPose,300),returnedScrollPose=scrollRotate(turnedScrollPose,-300);assert(turnedScrollPose.some((x,i)=>Math.abs(x-initialScrollPose[i])>.01));assert(returnedScrollPose.every((x,i)=>Math.abs(x-initialScrollPose[i])<1e-9));assert(Math.abs(Math.hypot(...turnedScrollPose)-1)<1e-10);assert(Math.abs(scrollRotate(initialScrollPose,SCROLL_REVOLUTION).reduce((sum,x,i)=>sum+x*initialScrollPose[i],0))>0.9999);const object={top:100,bottom:500},clip={top:60,bottom:750};assert.equal(ballStageLight({top:80,bottom:520},object,clip).opacity,1);assert.equal(ballStageLight({top:600,bottom:900},object,clip).opacity,BALL_BACKGROUND_OPACITY);assert.equal(ballStageLight({top:-500,bottom:0},object,clip).active,false);assert.equal(ballStageLight(null,object,clip).opacity,BALL_BACKGROUND_OPACITY);assert(!ballStageLight({top:80,bottom:520},object,{top:60,bottom:300}).active);assert(ballStageLight({top:200,bottom:550},object,clip).opacity> BALL_BACKGROUND_OPACITY);{const {ballInteractiveRange,ballPhasePose}=await build('src/ball-scroll.ts');
 // The interactive range is exactly where ballStageLight says active. The start phase makes the eight upright in its middle,
 // and the ball then keeps turning at the ordinary scroll rate about the same axis.
 for(const [slotTop,slotHeight,sphere,clipBox,max] of [[371,841,{top:139,bottom:761},{top:64,bottom:900},3800],[412,649,{top:234,bottom:610},{top:60,bottom:844},5000],[371,1407,{top:595,bottom:1325},{top:64,bottom:1920},3300],[377,325,{top:129,bottom:261},{top:60,bottom:390},3900]]){
  const range=ballInteractiveRange({top:slotTop,bottom:slotTop+slotHeight},sphere,clipBox,max);assert(range,'range exists');
  const active=y=>ballStageLight({top:slotTop-y,bottom:slotTop+slotHeight-y},sphere,clipBox).active;
  for(const y of [range.from+.01,(range.from+range.to)/2,range.to-.01])assert(active(y),'active inside range at '+y);
  assert(!active(range.to+3)&&(range.from<=0||!active(range.from-3)),'inactive just outside range');
  const mid=(range.from+range.to)/2,dot=(a,b)=>Math.abs(a.reduce((n,v,i)=>n+v*b[i],0));
  assert(dot(ballPhasePose(mid,mid),[0,0,0,1])>1-1e-12,'upright at the middle of the interactive range');
  for(const d of [-300,-40,25,400,1800])assert(dot(ballPhasePose(mid+d,mid),scrollRotate(ballPhasePose(mid,mid),d))>1-1e-12,'phase pose follows the ordinary scroll rotation');
  assert(dot(ballPhasePose(mid+90,mid),[0,0,0,1])<Math.cos(Math.PI*90/SCROLL_REVOLUTION)+1e-9&&dot(ballPhasePose(mid+90,mid),[0,0,0,1])>Math.cos(Math.PI*90/SCROLL_REVOLUTION)-1e-9,'the ball turns 360 degrees per revolution of scroll');}
 assert.equal(ballInteractiveRange({top:0,bottom:100},{top:0,bottom:400},{top:0,bottom:400},1000),null);}
 const {normalized,mul,identity,inverseRotate,forwardRotate,slerp,applyAngular}=await build('src/ball-geometry.ts');
 {const q=normalized([.2,.3,.4,.5]),v=[.2,.4,.6],w=forwardRotate(q,...v),back=inverseRotate(q,w[0],w[1],w[2]);assert(v.every((n,i)=>Math.abs(n-back[i])<1e-9));assert.deepEqual(mul(identity,q),q);assert(Math.abs(Math.hypot(...applyAngular(q,[.3,.2,-.1]))-1)<1e-9);assert(Math.abs(slerp(identity,q,1).reduce((s,x,i)=>s+x*q[i],0))>.999999);}
 const {sampleBallMaterial,windowGlyph}=await build('src/ball-material.ts');
 {const front=sampleBallMaterial(0,0,1,0,0,1,0),rear=sampleBallMaterial(0,0,1,0,0,-1,0),normal=sampleBallMaterial(0,0,1,1,0,0,0);assert(front.disc&&!front.windowFace);assert(rear.windowFace&&!rear.disc);assert.equal(windowGlyph(rear,true,false),' ');assert(!normal.disc&&!normal.windowFace);assert(normal.alpha>0&&normal.alpha<=1);}
 const {agentLabel}=await build('src/agent-labels.ts');assert.equal(agentLabel('profile','en'),'eric');assert.equal(agentLabel('profile','zh'),'eric');assert.equal(agentLabel('eng','en'),'engineering');assert.equal(agentLabel('eng','zh'),'工程');assert.equal(agentLabel('care','en'),'nursing');assert.equal(agentLabel('care','zh'),'護理');assert.equal(agentLabel('research','en'),'academia');assert.equal(agentLabel('research','zh'),'學術');
 const {backlogPace}=await build('src/build-pace.ts');assert.equal(backlogPace(0,0,1),1);assert(backlogPace(8000,.5,1)>=8);assert.equal(backlogPace(40000,1,1),20);assert.equal(backlogPace(100,.1,20),20);assert(backlogPace(2000,.6,1)>4);
 const {inferenceMotor,tokenFlowOwnsSurface,tapeCellIndex,visibleTapeCell}=await build('src/ball-behavior.ts');assert(inferenceMotor(0,true,.2)>3);assert(inferenceMotor(3.8,false,.2)<3.8);assert.equal(inferenceMotor(0,false,.2),0);
 {assert.equal(tokenFlowOwnsSurface(true,false,0),false,'pre-token inference may spin');assert.equal(tokenFlowOwnsSurface(true,false,1),true,'first real token owns the surface');assert.equal(tokenFlowOwnsSurface(false,true,20),true,'draining tape retains priority');assert.equal(tokenFlowOwnsSurface(false,false,20),false,'finished tape releases priority');assert.equal(inferenceMotor(3.8,true,.016),3.8,'motor continues alongside real tokens');assert(inferenceMotor(0,true,.2)>3,'pre-token inference motor');const capacity=240,head=132.6;const indices=Array.from({length:132},(_,i)=>tapeCellIndex(i,head,capacity));assert.equal(new Set(indices).size,indices.length,'one token per fixed projected cell');assert.equal(tapeCellIndex(131,head,capacity),239);assert.equal(tapeCellIndex(131,head+.2,capacity),239);assert.equal(tapeCellIndex(131,head+1,capacity),238);const slots=Array.from({length:capacity},(_,i)=>({protected:i===239}));assert.equal(visibleTapeCell(131,head,slots),-1);assert.equal(visibleTapeCell(130,head,slots),238);slots[239].protected=false;assert.equal(visibleTapeCell(131,head,slots),239);}
 const {stepAIOrientation,AI_IDLE_AXIS,AI_IDLE_SPEED,AI_WINDOW}=await build('src/ai-ball-motion.ts');{const dot=(a,b)=>Math.abs(a.reduce((n,v,i)=>n+v*b[i],0));assert(Math.abs(AI_IDLE_AXIS[0]-.5)<1e-9&&Math.abs(AI_IDLE_AXIS[1]+Math.sqrt(3)/2)<1e-9);let q=[0,0,0,1],v=[0,0,0];for(let i=0;i<180;i++){const next=stepAIOrientation(q,v,1/60,false);assert(dot(q,next.q)>.99);q=next.q;v=next.velocity;}assert(Math.abs(v[0]-AI_IDLE_SPEED*.5)<.001);for(let i=0;i<240;i++){const next=stepAIOrientation(q,v,1/60,true);assert(dot(q,next.q)>.99);q=next.q;v=next.velocity;}assert(dot(q,AI_WINDOW)>.999999&&Math.hypot(...v)<.02);const first=stepAIOrientation(q,v,1/60,false);assert(dot(first.q,q)>.9999);for(let i=0;i<90;i++){const next=stepAIOrientation(q,v,1/60,false);q=next.q;v=next.velocity;}assert(dot(q,AI_WINDOW)<.99&&Math.abs(Math.hypot(...q)-1)<1e-9);}
 const {noticesAt,visibleGlyphs,NOTICE_SENDER}=await build('src/terminal-notices.ts');
 assert.equal(NOTICE_SENDER,'eric@local');
 const night=noticesAt(new Date(2026,4,12,1));assert.equal(night.length,2);assert.equal(night[0].id,'night:2026-05-12');assert.equal(noticesAt(new Date(2026,4,12,5)).length,1);assert.equal(noticesAt(new Date(2026,10,21,14))[0].id,'magritte:2026-11-21');
 assert.equal(visibleGlyphs('還沒睡？',0).shown,'');assert.equal(visibleGlyphs('還沒睡？',1).shown,'還沒睡？');assert.equal(visibleGlyphs('Still up?',.5).shown+visibleGlyphs('Still up?',.5).remaining,'Still up?');
 const {reverseHistory}=await build('src/shell-history.ts');assert.deepEqual(reverseHistory(['ls','cat a','cat b'],'cat'),{index:2,value:'cat b'});assert.deepEqual(reverseHistory(['ls','cat a','cat b'],'cat',2),{index:1,value:'cat a'});assert.equal(reverseHistory(['ls'],'cat'),null);
 const {ballSnapshot,rotateScreen,writeBallState,readBallState}=await build('src/ball-state.ts');
 const snapshot=ballSnapshot([0,0,0,2],[1,2,3],4);assert.deepEqual(snapshot.q,[0,0,0,1]);const rotated=rotateScreen(snapshot,Math.PI/2,5);assert.ok(Math.abs(rotated.q[2]-Math.SQRT1_2)<1e-8);assert.equal(rotated.answer,4);assert.equal(rotated.spin[2],5);writeBallState(rotated);assert.deepEqual(readBallState(),rotated);
 const {scrambleRole,roleArticle,rolePhrase,scrambleRolePhrase}=await build('src/role-scramble.ts');
 for(const role of ['ENGINEER','NURSE']){
  const start=scrambleRole(role,0,()=>.3),middle=scrambleRole(role,.5,()=>.3);
  assert.equal(start.length,role.length);assert.match(start,/^[A-Z]+$/);assert.notEqual(start,role);
  assert.equal(middle.slice(0,Math.floor(role.length/2)),role.slice(0,Math.floor(role.length/2)));
  assert.notEqual(middle,role);assert.equal(scrambleRole(role,1),role);
 }
 assert.equal(roleArticle('ENGINEER'),'an');assert.equal(roleArticle('NURSE'),'a');
 for(const role of ['ENGINEER','NURSE']){
  const phrase=rolePhrase(role),start=scrambleRolePhrase(role,0,()=>.3),middle=scrambleRolePhrase(role,.5,()=>.3);
  assert.equal(start.length,phrase.length);assert.match(start,/^[a-z]{1,2} [a-z]+$/);
  assert.notEqual(start.split(' ')[0],roleArticle(role),'the article itself scrambles');
  assert.notEqual(start.split(' ')[1],role.toLowerCase());
  assert.equal(middle.slice(0,Math.floor(phrase.length/2)),phrase.slice(0,Math.floor(phrase.length/2)));
  assert.equal(scrambleRolePhrase(role,1),phrase);
 }
 assert.equal(rolePhrase('ENGINEER'),'an engineer');assert.equal(rolePhrase('NURSE'),'a nurse');
 console.log('PASS profession scramble resolves complete lowercase phrases and correct English articles');
 {const {rolePhrase:zhPhrase,scrambleRolePhrase:zhScramble,roleLead,roleLabel}=await build('src/role-scramble.ts');
  assert.equal(zhPhrase('ENGINEER','zh'),'工程師');assert.equal(zhPhrase('NURSE','zh'),'護理師');assert.equal(roleLead('zh')+zhPhrase('ENGINEER','zh'),'這不是工程師');assert.equal(roleLabel('zh'),'這不是工程師。這不是護理師。');
  for(const role of ['ENGINEER','NURSE']){const start=zhScramble(role,0,()=>.3,'zh'),target=zhPhrase(role,'zh');assert.equal(Array.from(start).length,3);assert.ok(Array.from(start).every((c,i)=>c!==Array.from(target)[i]),'every unsettled Chinese position changes');assert.equal(zhScramble(role,1,Math.random,'zh'),target);}
  const {rewriteFrame}=await build('src/rewrite-text.ts');
  const from='Software engineer',to='這不是工程師',erase=400,gap=100,write=600;
  assert.equal(rewriteFrame(from,to,0,erase,gap,write),from,'rewrite starts from the text on screen');
  assert.equal(rewriteFrame(from,to,erase/2,erase,gap,write),from.slice(0,9),'erase removes from the end, evenly');
  assert.equal(rewriteFrame(from,to,erase+gap/2,erase,gap,write),'','pause shows an empty line');
  assert.equal(rewriteFrame(from,to,erase+gap,erase,gap,write),'這','the first character appears when writing begins');
  assert.equal(rewriteFrame(from,to,erase+gap+write,erase,gap,write),to,'rewrite ends on the full target');
  let last=Infinity;for(let t=0;t<erase;t+=10){const n=Array.from(rewriteFrame(from,to,t,erase,gap,write)).length;assert.ok(n<=last);last=n;}
  console.log('PASS Chinese subtitle phrases and the shared erase-pause-write rewrite');}
 const {planRepair,repairAgents}=await build('src/gravity-repair.ts');
 const bodies=repairAgents.flatMap((agent,i)=>Array.from({length:7},(_,j)=>({agent,x:20+j*12,y:300+i*40,w:20,h:10,x0:100+i*60,y0:50+j*20,angle:1.2})));
 const initial=bodies.map(p=>({...p})),repair=planRepair(bodies,0,500,800);assert.equal(repairAgents.length,4);
 const core=[{agent:'profile',priority:2,x:10,y:30,w:12,h:12,x0:70,y0:90},{agent:'profile',priority:0,x:20,y:40,w:15,h:10,x0:80,y0:100},{agent:'profile',priority:1,x:30,y:50,w:20,h:30,x0:90,y0:110}];const authorRepair=planRepair(core,0,500,800);const homeAt=()=>{return [0,1,2].map(j=>{for(let t=0;t<=authorRepair.total;t+=5){authorRepair.step(t);if(core[j].x===core[j].x0)return t;}return Infinity;});};
 const order=homeAt();assert.ok(order[1]<=order[2]&&order[2]<=order[0],'core pieces start in priority order: '+order);assert.equal(authorRepair.step(authorRepair.total).restored,3);assert.ok(authorRepair.total<=2200,'repair stays quick: '+authorRepair.total);
 const seek=repair.step(60);assert.equal(seek.cursors.every(c=>c.phase==='seek'),true);assert.deepEqual(bodies,initial);
 const dragging=repair.step(250);assert.equal(dragging.cursors.every(c=>c.phase==='drag'),true);assert.ok(bodies.some((p,i)=>p.x!==initial[i].x));
 assert.ok(repair.step(900).restored>0);
 assert.equal(repair.step(repair.total).restored,bodies.length);assert.ok(bodies.every(p=>p.x===p.x0&&p.y===p.y0&&p.angle===0));
 const {rack,shoot,step,settle,place,canPlace,remaining,computerShot,computerPlacement,serializeMatch,deserializeMatch,firstContact,W,H,R}=await build('src/billiards-engine.ts');
 const {tableLayout,toScreen,toTable,aimAt}=await build('src/billiards-camera.ts');
 for(const [w,h,vertical] of [[1440,760,false],[374,600,true],[304,420,true],[600,270,false],[768,900,true]]){
  const c=tableLayout(w,h);assert.equal(c.vertical,vertical);
  for(const [x,y] of [[0,0],[W,H],[W/2,0],[W/2,H],[220,250],[680,250]]){
   const p=toScreen(c,x,y),back=toTable(c,p.x,p.y);
   assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);assert.ok(Math.abs(back.x-x)<1e-8&&Math.abs(back.y-y)<1e-8);
  }
  const cue=toScreen(c,220,250),rack=toScreen(c,680,250);
  assert.ok(vertical?cue.y>rack.y:cue.x<rack.x);
  assert.ok(Math.abs(aimAt(220,250,680,250,1,c.scale))<1e-8);
  assert.equal(aimAt(220,250,220,250,1,c.scale),1);
 }
 const short=tableLayout(374,320,true);assert.equal(short.vertical,true,'portrait device stays vertical when controls leave a landscape-shaped canvas');
 const shortCue=toScreen(short,220,250),shortRack=toScreen(short,680,250);assert.ok(shortCue.y>shortRack.y);
 let m=rack();assert.equal(m.balls.length,16);assert.equal(new Set(m.balls.map(b=>b.id)).size,16);
 for(const a of m.balls)for(const b of m.balls)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=2*R-.01);
 assert.ok(computerShot(m));assert.ok(firstContact(m,0).target);assert.equal(firstContact(m,Math.PI).target,null);assert.equal(deserializeMatch(serializeMatch(m)).balls.length,16);assert.equal(deserializeMatch('{broken'),null);assert.equal(shoot(m,0,.85),true);assert.equal(shoot(m,0,.85),false);
 for(let i=0;i<240*30&&m.phase==='moving';i++)step(m,1/240);
 assert.notEqual(m.phase,'moving');assert.ok(m.balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.vx)));
 assert.ok(m.balls.filter(b=>!b.down).every(b=>b.x>=-R&&b.x<=W+R&&b.y>=-R&&b.y<=H+R));
 m=rack();m.breaking=false;m.phase='moving';m.first=1;m.balls.find(b=>b.id===1).down=true;m.sunk=[{id:1,pocket:0}];settle(m);assert.deepEqual(m.groups,['solid','stripe']);assert.equal(m.player,0);assert.equal(remaining(m),6);
 m.phase='moving';m.first=9;m.sunk=[];m.rail.add(9);settle(m);assert.equal(m.phase,'place');assert.equal(m.player,1);assert.equal(canPlace(m,m.balls.find(b=>b.id===8).x,m.balls.find(b=>b.id===8).y),false);assert.ok(computerPlacement(m));assert.equal(place(m,200,200),true);assert.equal(m.balls[0].down,false);
 m=rack();m.breaking=false;m.groups=['solid','stripe'];m.first=8;m.sunk=[{id:8,pocket:0}];m.balls.find(b=>b.id===8).down=true;settle(m);assert.equal(m.winner,1);
 m=rack();m.breaking=false;m.groups=['solid','stripe'];for(const b of m.balls)if(b.id>0&&b.id<8)b.down=true;m.called=2;m.first=8;m.sunk=[{id:8,pocket:2}];m.balls.find(b=>b.id===8).down=true;settle(m);assert.equal(m.winner,0);
 m=rack();m.breaking=false;m.groups=['solid','stripe'];for(const b of m.balls)if(b.id>0&&b.id<8)b.down=true;m.called=2;m.first=8;m.sunk=[{id:8,pocket:3}];m.balls.find(b=>b.id===8).down=true;settle(m);assert.equal(m.winner,1);
 const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const memory=await build('src/visitor-memory.ts');assert.match(memory.spoilerFile('ls .eggs','en').text,/\[locked\]/);assert.match(memory.spoilerFile('cat .eggs/20','en').text,/SPOILER WARNING/);assert.doesNotMatch(memory.spoilerFile('cat .eggs/20','en').text,/rack/);assert.match(memory.spoilerFile('cat .eggs/20 --spoiler','en').text,/billiards/);assert.equal(memory.discovered().length,0);memory.discover('billiards');assert.match(memory.spoilerFile('cat .eggs/20','en').text,/billiards/);
 memory.saveVisit('post:example',80,'abcdef1');memory.savePose([0,0,0,1]);assert.deepEqual(memory.loadPose(),[0,0,0,1]);assert.deepEqual(memory.previousVisit().read,['example']);
 const {shellCommand}=await build('src/easter-eggs.ts');assert.equal(shellCommand('gravity australia','en').action,'reverse');assert.equal(shellCommand('gravity AUS','en',true).action,'reverse');assert.equal(shellCommand('gravity space','en').action,'zero');assert.equal(shellCommand('gravity reset','en').action,'gravity-reset');assert.equal(shellCommand('gravity off','en',true).action,'gravity-reset');assert.equal(shellCommand('billiards','en').action,'billiards');assert.equal(shellCommand('disassemble','en').action,'disassemble');assert.equal(shellCommand('42','en').action,'forty-two');assert.equal(shellCommand('42 --replay','zh',true).action,'forty-two');assert.equal(shellCommand('0x2a','en').href,'#/writing/.answer');assert.equal(shellCommand('cat .answer','en').href,'#/writing/.answer');assert.equal(shellCommand('what is 42?','en',true),null);assert.equal(shellCommand('git blame','en').action,'blame');assert.match(shellCommand('cat experience | grep AI','en').text,/AI/);assert.match(shellCommand('ls projects | wc -l','en').text,/^\d+$/);assert.equal(shellCommand('what is billiards?','en',true),null);assert.match(shellCommand('rm -rf /','en').text,/command not found/);
 const paths=await build('src/shell-paths.ts');assert.equal(paths.resolvePath('../.eggs','~/projects'),'~/.eggs');assert.equal(paths.resolvePath('/weekly'),'~/weekly');assert.equal(paths.lineDiff('a\nb\nc','a\nnew\nb\nc'),'+ new');
 assert.equal(shellCommand('cd .eggs','en').cwd,'~/.eggs');assert.match(shellCommand('ls','en',false,0,new Date(),'~/.eggs').text,/\[locked\]/);assert.match(shellCommand('cat 21','en',false,0,new Date(),'~/.eggs').text,/SPOILER WARNING/);assert.equal(shellCommand('sbar','en').action,'sbar');
 const projectFiles=shellCommand('ls projects','en').text.split('\n');assert.ok(projectFiles.length>=1&&projectFiles[0].endsWith('.json'));assert.match(shellCommand('cat projects/'+projectFiles[0],'en').text,/"title"/);assert.match(shellCommand('cat '+projectFiles[0],'en',false,0,new Date(),'~/projects').text,/"title"/);assert.equal(shellCommand('wc -l projects','en').text,String(projectFiles.length));assert.match(shellCommand('cat ../.sig','en',false,0,new Date(),'~/projects').text,/FNV-1a/);assert.match(shellCommand('moon','en').text,/%/);
 const {renderMarkdown}=await build('src/markdown.ts');const md=renderMarkdown('~~~'.replace(/~/g,'`')+'ts\nconst x = "<script>";\n'+'~~~'.replace(/~/g,'`')+'\n\n| A | B |\n| --- | --- |\n| x | y |');assert.match(md,/class="language-ts"/);assert.match(md,/&lt;script&gt;/);assert.match(md,/<th scope="col">A<\/th>/);assert.doesNotMatch(md,/<script>/);
 const {zoomFocus,FOCUS_POINT,poolReturnPose,poolTransitionPose,poolPoseProgress}=await build('src/billiards-transition.ts');
 {const target=[0,1,0,0],start=poolReturnPose(0,target),mid=poolReturnPose(.5,target),end=poolReturnPose(1,target);assert(Math.abs(start[3])>.99999);assert(Math.abs(end[1])>.99999);assert(Math.abs(mid[1])<.99999);assert(Math.abs(Math.hypot(...mid)-1)<1e-9);assert(Math.abs(poolReturnPose(.5,[0,0,0,1])[3])<.99,'a return to the front still rolls');}
 {const dot=(a,b)=>Math.abs(a.reduce((n,v,i)=>n+v*b[i],0));for(const raw of [[0,1,0,0],[0,0,1,0],[.2,.6,.4,.66],[0,0,0,1]]){const n=Math.hypot(...raw),saved=raw.map(v=>v/n),upright=[0,0,0,1];assert(dot(poolTransitionPose(0,saved),saved)>.999999);assert(dot(poolTransitionPose(FOCUS_POINT,saved),upright)>.999999);assert(dot(poolTransitionPose(1,saved),upright)>.999999);assert.equal(poolPoseProgress(0),1);assert.equal(poolPoseProgress(FOCUS_POINT),0);assert(poolPoseProgress(FOCUS_POINT/2)>.49&&poolPoseProgress(FOCUS_POINT/2)<.51);const frames=Array.from({length:121},(_,i)=>poolTransitionPose(i/120,saved));assert(frames.some(q=>dot(q,saved)<.98&&dot(q,upright)<.98),'actual intermediate orientation');assert(frames.every((q,i)=>Math.abs(Math.hypot(...q)-1)<1e-9&&(!i||dot(q,frames[i-1])>.97)),'normalized continuous rotation, no jumps');}}

 for(const [w,h] of [[390,600],[1440,1000],[844,390]]){
  const home={x:w*.7,y:h*.25,radius:70},table={x:w*.4,y:h*.6,radius:5};
  const first=zoomFocus(0,home,table,w,h),peak=zoomFocus(FOCUS_POINT,home,table,w,h),last=zoomFocus(1,home,table,w,h);
  assert.deepEqual(first.focus,home);assert.ok(Math.abs(last.focus.radius-table.radius)<1e-7);assert.ok(Math.abs(last.focus.x-table.x)<1e-7);assert.ok(Math.abs(last.focus.y-table.y)<1e-7);
  assert.equal(peak.focus.x,w/2);assert.equal(peak.focus.y,h/2);assert.ok(peak.focus.radius>home.radius*1.4);
  assert.ok(zoomFocus(.2,home,table,w,h).focus.radius>home.radius);assert.ok(zoomFocus(.8,home,table,w,h).focus.radius>table.radius);
  assert.equal(first.tableReveal,0);assert.equal(last.tableReveal,1);assert.equal(first.heroAlpha,1);assert.equal(last.heroAlpha,0);
 }
 const {orbitFrame,orbitTargetBox}=await build('src/orbit-transition.ts');const orbit={from:{x:30,y:200,radius:20,ring:0},to:{x:200,y:100,radius:50,ring:1},start:0,duration:1000};assert.deepEqual(orbitFrame(orbit,0),orbit.from);assert.deepEqual(orbitFrame(orbit,1000),orbit.to);const half=orbitFrame(orbit,500);assert.deepEqual(half,{x:115,y:150,radius:35,ring:.5});assert.deepEqual(orbitFrame({from:half,to:orbit.from,start:500,duration:500},500),half);
 {for(const [w,h,header,dock] of [[320,568,48,450],[390,480,48,340],[390,844,48,720],[1440,900,40,795]]){const o=orbitTargetBox(0,0,w,h,header,dock),extent=o.radius*1.78;assert(o.radius>0&&o.x-extent>=0&&o.x+extent<=w&&o.y-extent>=header&&o.y+extent<=dock,'whole orbit fits actual usable viewport');}}

 const {approachGravity,acceleration}=await build('src/gravity-mode.ts');
 let g=0;g=approachGravity(g,acceleration.moon,1/120);assert.ok(g>0&&g<260);
 for(let i=0;i<240;i++)g=approachGravity(g,260,1/120);assert.equal(g,260);
 g=approachGravity(g,-1500,1/120);assert.ok(g<260&&g>-1500);
 for(let i=0;i<240;i++)g=approachGravity(g,-1500,1/120);assert.equal(g,-1500);
 assert.equal(approachGravity(-1500,0,1/120,true),0);
 const {trailCellOccupied}=await build('src/trace-field.ts');{let core=0,middle=0,edge=0;for(let x=-48;x<48;x++)for(let y=-48;y<48;y++){const a=trailCellOccupied(x,y,.9),b=trailCellOccupied(x,y,.4),c=trailCellOccupied(x,y,.2);core+=Number(a);middle+=Number(b);edge+=Number(c);assert(!c||b);assert(!b||a);assert.equal(a,trailCellOccupied(x+4,y+4,.9));assert.equal(b,trailCellOccupied(x+4,y+4,.4));assert.equal(c,trailCellOccupied(x+4,y+4,.2));}assert.equal(core,96*96/2);assert.equal(middle,96*96/4);assert.equal(edge,96*96/8);}
 const {moveTrace}=await build('src/trace-motion.ts');
 const glyph={x:30,y:40,vx:0,vy:0};moveTrace(glyph,.05,0,1500,200,500,0);assert.ok(glyph.y>40&&glyph.vy>0);const oldV=glyph.vy;moveTrace(glyph,.05,0,0,200,500,0);assert.equal(glyph.vy,oldV);moveTrace(glyph,.05,0,-1500,200,500,0);assert.equal(glyph.vy,0);
 const edge={x:20,y:499,vx:0,vy:200};moveTrace(edge,.05,0,1500,200,500,0);assert.equal(edge.y,500);assert.ok(edge.vy<0);
 console.log('PASS trail gravity direction and momentum');
 console.log('PASS reversible zoom focus, full-screen peak and continuous gravity acceleration');
 const machines=await build('src/oracle-machine-engine.ts');
 for(const name of machines.machineScenes){assert.equal(shellCommand(name,'en',false).action,name);assert.equal(shellCommand('$ '+name,'en',true).action,name);assert.equal(shellCommand(name,'en',true),null);}
 assert.equal(shellCommand('what is minerva?','en',true),null);
 for(const topic of ['minerva','ouroboros'])for(const flag of ['--documents','-documents','-d'])assert.equal(shellCommand(topic+' '+flag,'en').action,topic+'-documents');
 assert.equal(shellCommand('oroboros --documents','en').action,'ouroboros-documents');
 const {topicMatches}=await build('src/research-topic.ts');
 const legacy={slug:'ouroboros-auto-experimentation',category:"Minerva's Den",tags:['Ouroboros']};
 assert.equal(topicMatches('ouroboros',legacy),true);assert.equal(topicMatches('minerva',legacy),false);
 assert.equal(topicMatches('minerva',{slug:'minervas-den-architecture',category:"Minerva's Den",tags:[]}),true);
 const pend=machines.newPendulum('earth'),initialEnergy=machines.energy(pend).total;
 for(let i=0;i<1200;i++)machines.pendulumStep(pend,1/120);
 assert.ok(Math.abs(machines.energy(pend).total-initialEnergy)<.15);
 const zero=machines.newPendulum('zero');zero.omega=1;machines.pendulumStep(zero,.1);assert.equal(zero.omega,1);
 const pong=machines.newPong();pong.wait=0;pong.x=46;pong.vx=-400;pong.y=pong.left;machines.pongStep(pong,1/120,false,300,300);assert.ok(pong.vx>0);
 const min=machines.newMinerva(),ouro=machines.newOuroboros(),initialBest=ouro.best;
 for(let i=0;i<3600;i++){machines.minervaStep(min,1/120);machines.ouroStep(ouro,1/120);}
 assert.ok(min.completed>0&&min.retried>0&&min.packets.length<=72);
 assert.ok(ouro.accepted>0&&ouro.rejected>0&&ouro.best>=initialBest&&ouro.records.length<=96&&ouro.active.length<=24);
 console.log('PASS oracle machine physics and research simulations');
 console.log('PASS billiards rules, bounded physics, spoiler gating, local memory and virtual shell');
}finally{rmSync(dir,{recursive:true,force:true});}

