/** Protect rendered text lines, images and interactive surfaces, not entire columns.
 * This geometry is local to the page and is never transmitted.
 * `veils` (optional) receives one softer box per line of page copy, as tall as the line pitch,
 * so the gap between two lines of text is quieter too, not only the letters themselves. */
export function protectedRects(includeBall=true,returning=false,veils?:DOMRect[]){
 const result:DOMRect[]=[];
 const gravity=returning?null:document.querySelector('.gravity-world'),scene=returning?null:document.querySelector('.secret-scene');
 const roots=gravity?document.querySelectorAll<HTMLElement>('.gravity-bar,.brand,.site-footer'):scene?scene.querySelectorAll<HTMLElement>('.scene-bar,.pool-score,.scene-controls,.scene-note'):document.querySelectorAll<HTMLElement>('main:not([hidden] main), .boot, .site-header, .site-footer,.hl-dialog,.visit-memory,.blame-banner,.morse-readout');
 const visible=(r:DOMRect)=>r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
 const range=document.createRange();
 // Resolve every real clipping ancestor, including nested terminal history and
 // preformatted output. Reserved layout, hidden panels and untyped text do not
 // cast a foreground mask. Cache style/clip information per geometry pass.
 const styles=new WeakMap<Element,CSSStyleDeclaration>();
 const style=(el:Element)=>{let s=styles.get(el);if(!s){s=getComputedStyle(el);styles.set(el,s);}return s;};
 const hidden=new WeakMap<Element,boolean>();
 const isHidden=(el:Element):boolean=>{
  const cached=hidden.get(el);if(cached!==undefined)return cached;
  const s=style(el),parent=el.parentElement;
  const closed=parent instanceof HTMLDetailsElement&&!parent.open&&el!==parent.querySelector(':scope > summary');
  const value=el.hasAttribute('hidden')||el.matches('.sr-only,script,style,.shell-measure,.build-cursor')||s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0||s.contentVisibility==='hidden'||closed||!!(parent&&isHidden(parent));
  hidden.set(el,value);return value;
 };
 const clipCache=new WeakMap<Element,DOMRect>();
 const clipping=(el:Element):DOMRect=>{
  const cached=clipCache.get(el);if(cached)return cached;
  const parent=el.parentElement;let box=parent?clipping(parent):new DOMRect(0,0,innerWidth,innerHeight);
  if(el===document.documentElement||el===document.body){clipCache.set(el,box);return box;}
  if(el instanceof HTMLElement&&el.dataset.routeCarry!==undefined){const r=el.getBoundingClientRect(),[t,z,b,l]=(el.dataset.routeCarryClip??'0,0,0,0').split(',').map(Number);box=new DOMRect(r.left+l,r.top+t,Math.max(0,r.width-l-z),Math.max(0,r.height-t-b));clipCache.set(el,box);return box;}
  // The boot screen leaves by a clip-path wipe. Text already wiped away no longer cuts the ball.
  if(el instanceof HTMLElement&&el.classList.contains('boot')){const m=/inset\(([^)]*)\)/.exec(style(el).clipPath);if(m){const r=el.getBoundingClientRect(),v=m[1].trim().split(/\s+/),at=(token:string|undefined,size:number)=>token?token.endsWith('%')?parseFloat(token)/100*size:parseFloat(token)||0:0;const t=at(v[0],r.height),rt=at(v[1]??v[0],r.width),bt=at(v[2]??v[0],r.height),lt=at(v[3]??v[1]??v[0],r.width);box=new DOMRect(Math.max(box.left,r.left+lt),Math.max(box.top,r.top+t),Math.max(0,Math.min(box.right,r.right-rt)-Math.max(box.left,r.left+lt)),Math.max(0,Math.min(box.bottom,r.bottom-bt)-Math.max(box.top,r.top+t)));}}
  const s=style(el),x=/^(auto|scroll|hidden|clip|overlay)$/.test(s.overflowX),y=/^(auto|scroll|hidden|clip|overlay)$/.test(s.overflowY);
  if((x||y)&&el instanceof HTMLElement){const b=el.getBoundingClientRect(),left=b.left+el.clientLeft,top=b.top+el.clientTop;
   const l=x?Math.max(box.left,left):box.left,t=y?Math.max(box.top,top):box.top,r=x?Math.min(box.right,left+el.clientWidth):box.right,d=y?Math.min(box.bottom,top+el.clientHeight):box.bottom;
   box=new DOMRect(l,t,Math.max(0,r-l),Math.max(0,d-t));}
  if(el instanceof HTMLElement&&el.dataset.routeCut){const [right,bottom]=el.dataset.routeCut.split(',').map(Number),r=el.getBoundingClientRect();const l=Math.max(box.left,r.left),t=Math.max(box.top,r.top),z=Math.min(box.right,r.right-right),d=Math.min(box.bottom,r.bottom-bottom);box=new DOMRect(l,t,Math.max(0,z-l),Math.max(0,d-t));}
  clipCache.set(el,box);return box;
 };
 const clipped=(r:DOMRect,el:Element)=>{const b=clipping(el),l=Math.max(r.left,b.left),t=Math.max(r.top,b.top),right=Math.min(r.right,b.right),bottom=Math.min(r.bottom,b.bottom);return new DOMRect(l,t,Math.max(0,right-l),Math.max(0,bottom-t));};
 // During a page change, letters not typed yet (or already deleted) are transparent and
 // the block is clipped to its typed rows: neither may cut a blank room into the ball.
 const erasedFrom=new Map<Node,number>();
 const registry=typeof CSS!=='undefined'&&'highlights' in CSS?CSS.highlights.get('route-erased'):undefined;
 registry?.forEach(r=>{const at=(r as Range).startContainer;erasedFrom.set(at,Math.min(erasedFrom.get(at)??Infinity,(r as Range).startOffset));});
 const typedRows=(r:DOMRect,el:Element):DOMRect[]=>{
  const carry=el.closest<HTMLElement>('[data-route-bands]');if(!carry)return [r];
  const box=carry.getBoundingClientRect(),rows=carry.dataset.routeBands?carry.dataset.routeBands.split(';').map(s=>s.split(',').map(Number)):[];
  return rows.map(([t,b,x])=>{const l=Math.max(r.left,box.left),top=Math.max(r.top,box.top+t),right=Math.min(r.right,box.left+x),bottom=Math.min(r.bottom,box.top+b);return new DOMRect(l,top,Math.max(0,right-l),Math.max(0,bottom-top));});
 };
 if(gravity){for(const el of gravity.querySelectorAll<HTMLElement>('.gravity-piece,.gravity-repair-cursor')){if(getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).opacity==='0')continue;const r=el.getBoundingClientRect();if(visible(r))result.push(r);}
  const orbit=gravity.querySelector<HTMLElement>('.gravity-orbit[data-active=true]');if(orbit){const x=Number(orbit.dataset.x),y=Number(orbit.dataset.y),r=Number(orbit.dataset.radius)*(1+.78*Number(orbit.dataset.ring));if(Number.isFinite(x+y+r)&&r>0){const box=new DOMRect(x-r,y-r,2*r,2*r);if(visible(box))result.push(box);}}}
 if(includeBall&&!gravity&&!scene){const c=document.querySelector<HTMLCanvasElement>('.persistent-ball[data-background=false] .ball-canvas');if(c){const box=c.getBoundingClientRect(),r=Number(c.dataset.ballDiameter)/2,x=box.left+Number(c.dataset.ballCenterX),y=box.top+Number(c.dataset.ballCenterY);if(Number.isFinite(x+y+r)&&r>0)result.push(new DOMRect(x-r,y-r,r*2,r*2));}}
 // Game and split artwork are composited above the trail, not masked as entire rectangles.
 for(const root of roots){
  if(isHidden(root)||!visible(root.getBoundingClientRect()))continue;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){
   if(!node.textContent?.trim())return NodeFilter.FILTER_REJECT;
   const el=node.parentElement;
   if(!el||isHidden(el))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;
  }});
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const el=node.parentElement!;
   if(!visible(el.getBoundingClientRect()))continue;
   range.selectNodeContents(node);
   const cut=erasedFrom.get(node);if(cut!==undefined){if(cut<=0)continue;range.setEnd(node,Math.min(cut,(node as Text).data.length));}
   const reading=veils&&!gravity&&!scene&&el.closest('main')?lineVeil(style(el)):null;
   for(const r of range.getClientRects()){const box=clipped(r,el);if(visible(box)){result.push(box);if(reading)veils!.push(reading(box));}}
  }
  for(const el of root.querySelectorAll<HTMLElement>('img,svg,canvas,button,input,select,textarea,[contenteditable]')){
   if(isHidden(el))continue;
   for(const r of typedRows(clipped(el.getBoundingClientRect(),el),el))if(visible(r))result.push(r);
  }
 }
 // Drawn rules are part of the page too: the ball must be cut around them, not run through them.
 if(!gravity&&!scene)for(const el of document.querySelectorAll<HTMLElement>('main:not([hidden] main) :is(.content-section,.oracle-topics,.oracle-status,.post-row)')){
  if(isHidden(el))continue;const b=el.getBoundingClientRect(),s=style(el);if(!b.width)continue;
  // While a page is being typed in or out, a rule exists only inside the rows already typed.
  const line=(y:number)=>{for(const r of typedRows(new DOMRect(b.left,y-1,b.width,3),el))if(visible(r))result.push(r);};
  if(parseFloat(s.borderTopWidth)>0&&s.borderTopStyle!=='none')line(b.top);
  if(parseFloat(s.borderBottomWidth)>0&&s.borderBottomStyle!=='none')line(b.bottom);
  if(el.classList.contains('content-section')){for(const r of typedRows(new DOMRect(b.left,b.top-10,14,18),el))if(visible(r))result.push(r);}
 }
 return result;
}

/** Grow a text box to its full line pitch, and a little sideways. Cached math, no layout reads. */
function lineVeil(s:CSSStyleDeclaration){
 const size=parseFloat(s.fontSize)||16,pitch=parseFloat(s.lineHeight)||size*1.3;
 return (box:DOMRect)=>{const grow=Math.min(12,Math.max(0,(pitch-box.height)/2))+2;return new DOMRect(box.left-VEIL_SIDE,box.top-grow,box.width+VEIL_SIDE*2,box.height+grow*2);};
}
const VEIL_SIDE=10;
