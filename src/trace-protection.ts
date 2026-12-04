/** Protect rendered text lines, images and interactive surfaces, not entire columns.
 * This geometry is local to the page and is never transmitted. */
export function protectedRects(){
 const result:DOMRect[]=[];
 const gravity=document.querySelector('.gravity-world'),scene=document.querySelector('.secret-scene');
 const roots=gravity?document.querySelectorAll<HTMLElement>('.gravity-bar,.brand'):scene?scene.querySelectorAll<HTMLElement>('.scene-bar,.pool-score,.scene-controls,.scene-note'):document.querySelectorAll<HTMLElement>('main:not([hidden] main), .site-header, .site-footer,.hl-dialog,.visit-memory,.blame-banner,.morse-readout');
 const visible=(r:DOMRect)=>r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
 const range=document.createRange();
 if(gravity){for(const el of gravity.querySelectorAll<HTMLElement>('.gravity-piece,.gravity-orbit[data-active=true] canvas')){if(getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).opacity==='0')continue;const r=el.getBoundingClientRect();if(visible(r))result.push(r);}}
 if(scene){for(const el of scene.querySelectorAll<HTMLElement>('.pool-table,.split-canvas,.pool-transition[data-active=true]')){const r=el.getBoundingClientRect();if(visible(r))result.push(r);}}
 for(const root of roots){
  if(!visible(root.getBoundingClientRect()))continue;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){
   if(!node.textContent?.trim())return NodeFilter.FILTER_REJECT;
   const el=node.parentElement;
   if(!el||el.closest('[hidden],.sr-only,script,style,.build-ink,.build-cursor'))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;
  }});
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const el=node.parentElement!;
   if(!visible(el.getBoundingClientRect()))continue;
   range.selectNodeContents(node);
   for(const r of range.getClientRects())if(visible(r))result.push(r);
  }
  for(const el of root.querySelectorAll<HTMLElement>('img,svg,canvas,button,input,select,textarea,pre,table,[contenteditable]')){
   if(el.closest('[hidden],.sr-only'))continue;
   const r=el.getBoundingClientRect();if(visible(r))result.push(r);
  }
 }
 return result;
}
