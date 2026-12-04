// Keep document-flow reservation separate from the live floating prompt.
export function gravityDock(footer:HTMLElement|null,reduced:boolean){
 const root=document.documentElement,prompt=footer?.querySelector<HTMLElement>('.shared-prompt-row'),original=prompt?.getBoundingClientRect();
 const nodes=[footer?.querySelector<HTMLElement>('.gravity-transcript'),footer?.querySelector<HTMLElement>('.footer-links'),footer?.querySelector<HTMLElement>('.footer-details')];
 const heights=nodes.map(n=>n?.getBoundingClientRect().height??0),inert=nodes.map(n=>n?.inert??false);
 const ai=footer?.dataset.session==='ai',visible=!!original&&original.bottom>0&&original.top<innerHeight;
 let frame=0,open=visible?1:0,shift=0,disposed=false;
 const originalTop=()=>visible&&original?original.top:(original&&original.bottom<0?-(original.height+20):((window.visualViewport?.offsetTop??0)+(window.visualViewport?.height??innerHeight)+8));
 const paint=(amount:number,top:number|null,phase:string)=>{
  open=amount;root.style.setProperty('--gravity-dock-open',String(amount));root.dataset.gravityDock=phase;
  if(footer)footer.dataset.dockPhase=phase;
  const natural=(prompt?.getBoundingClientRect().top??0)-shift;
  shift=top===null?0:top-natural;
  root.style.setProperty('--gravity-dock-shift',shift+'px');
 };
 const tween=(to:number,returning:boolean,done:()=>void)=>{
  cancelAnimationFrame(frame);const start=performance.now(),from=open,fromTop=prompt?.getBoundingClientRect().top??0,duration=reduced?0:420;
  const tick=(now:number)=>{
   if(disposed)return;
   const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1,u=t*t*t*(t*(t*6-15)+10);
   const target=returning?originalTop():null;
   // Determine the dock's natural prompt coordinate at the current height.
   paint(from+(to-from)*u,null,returning?'unfolding':'folding');
   const dest=target??(prompt?.getBoundingClientRect().top??fromTop);
   paint(open,fromTop+(dest-fromTop)*u,returning?'unfolding':'folding');
   if(t<1)frame=requestAnimationFrame(tick);else{frame=0;done();}
  };tick(start);
 };
 const enter=()=>{
  if(!footer)return;
  root.style.setProperty('--gravity-dock-history',(ai?0:heights[0])+'px');
  root.style.setProperty('--gravity-dock-links',heights[1]+'px');
  root.style.setProperty('--gravity-dock-details',heights[2]+'px');
  nodes.forEach(n=>{if(n)n.inert=true;});
  paint(open,originalTop(),'folding');
  tween(0,false,()=>paint(0,null,'compact'));
 };
 const restore=(done:()=>void)=>{if(!footer||reduced){done();return;}tween(visible?1:0,true,done);};
 const dispose=()=>{disposed=true;cancelAnimationFrame(frame);nodes.forEach((n,i)=>{if(n)n.inert=inert[i];});delete root.dataset.gravityDock;if(footer)delete footer.dataset.dockPhase;for(const key of ['open','shift','history','links','details'])root.style.removeProperty('--gravity-dock-'+key);};
 return {enter,restore,dispose};
}
