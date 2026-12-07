/** Keep the block the reader is on under their eyes when the page text changes length (language switch).
 * Hold before the change, release after React has committed it. Works on every route, not only articles. */
const BLOCKS='main :is(h1,h2,h3,p,pre,table,li,.record,.publication)';
export function holdReadingAnchor():(()=>void)|null{
 const root=document.documentElement;
 if(scrollY<=1||root.dataset.gravity||root.dataset.secretScene)return null;
 const line=Math.max(60,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)+4;
 const blocks=Array.from(document.querySelectorAll<HTMLElement>(BLOCKS));
 const index=blocks.findIndex(b=>{const r=b.getBoundingClientRect();return r.height>0&&r.bottom>line;});
 if(index<0)return null;
 const held=blocks[index],top=held.getBoundingClientRect().top;
 return()=>{
  // The same node survives a text change; a re-rendered article body falls back to the same position in the list.
  const next=held.isConnected?held:document.querySelectorAll<HTMLElement>(BLOCKS)[index];
  if(next){const delta=next.getBoundingClientRect().top-top;if(Math.abs(delta)>.5)window.scrollTo({top:scrollY+delta,behavior:'instant'});}
 };
}
