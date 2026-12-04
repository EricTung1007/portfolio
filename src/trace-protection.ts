/** Protect rendered text lines, images and interactive surfaces, not entire columns.
 * This geometry is local to the page and is never transmitted. */
export function protectedRects(includeBall=true){
 const result:DOMRect[]=[];
 const gravity=document.querySelector('.gravity-world'),scene=document.querySelector('.secret-scene');
 const roots=gravity?document.querySelectorAll<HTMLElement>('.gravity-bar,.brand,.site-footer'):scene?scene.querySelectorAll<HTMLElement>('.scene-bar,.pool-score,.scene-controls,.scene-note'):document.querySelectorAll<HTMLElement>('main:not([hidden] main), .site-header, .site-footer,.hl-dialog,.visit-memory,.blame-banner,.morse-readout');
 const visible=(r:DOMRect)=>r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
 const range=document.createRange();
 const clipped=(r:DOMRect,el:Element)=>{const scroller=el.closest('.chat-scroll');if(!scroller)return r;const b=scroller.getBoundingClientRect(),left=Math.max(r.left,b.left),top=Math.max(r.top,b.top),right=Math.min(r.right,b.right),bottom=Math.min(r.bottom,b.bottom);return new DOMRect(left,top,Math.max(0,right-left),Math.max(0,bottom-top));};
 if(gravity){for(const el of gravity.querySelectorAll<HTMLElement>('.gravity-piece,.gravity-repair-cursor')){if(getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).opacity==='0')continue;const r=el.getBoundingClientRect();if(visible(r))result.push(r);}
  const orbit=gravity.querySelector<HTMLElement>('.gravity-orbit[data-active=true]');if(orbit){const x=Number(orbit.dataset.x),y=Number(orbit.dataset.y),r=Number(orbit.dataset.radius)*(1+.78*Number(orbit.dataset.ring));if(Number.isFinite(x+y+r)&&r>0){const box=new DOMRect(x-r,y-r,2*r,2*r);if(visible(box))result.push(box);}}}
 if(includeBall&&!gravity&&!scene){const c=document.querySelector<HTMLCanvasElement>('.persistent-ball[data-background=false] .ball-canvas');if(c){const box=c.getBoundingClientRect(),r=Number(c.dataset.ballDiameter)/2,x=box.left+Number(c.dataset.ballCenterX),y=box.top+Number(c.dataset.ballCenterY);if(Number.isFinite(x+y+r)&&r>0)result.push(new DOMRect(x-r,y-r,r*2,r*2));}}
 // Game and split artwork are composited above the trail, not masked as entire rectangles.
 for(const root of roots){
  if(!visible(root.getBoundingClientRect()))continue;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){
   if(!node.textContent?.trim())return NodeFilter.FILTER_REJECT;
   const el=node.parentElement;
   if(!el||el.closest('[hidden],.sr-only,script,style,.build-ink,.build-cursor,.identity-reserve,.role-reserve,.terminal-unsent'))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;
  }});
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const el=node.parentElement!;
   if(!visible(el.getBoundingClientRect()))continue;
   range.selectNodeContents(node);
   for(const r of range.getClientRects()){const box=clipped(r,el);if(visible(box))result.push(box);}
  }
  for(const el of root.querySelectorAll<HTMLElement>('img,svg,canvas,button,input,select,textarea,pre,table,[contenteditable]')){
   if(el.closest('[hidden],.sr-only'))continue;
   const r=clipped(el.getBoundingClientRect(),el);if(visible(r))result.push(r);
  }
 }
 return result;
}
