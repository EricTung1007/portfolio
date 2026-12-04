/** A physical text piece is one actual rendered line, not the paragraph's empty box.
 * BuildText's invisible reserve is the canonical full text. Its animated duplicate is excluded.
 */
export type TextPiece={text:string;rect:DOMRect};
export function captureLines(el:HTMLElement):TextPiece[]{
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(node){const parent=node.parentElement;if(!parent||parent.closest('.build-ink,.build-cursor,.identity-reserve,.identity-caret,.role-reserve,.sr-only,[hidden]'))return NodeFilter.FILTER_REJECT;return node.textContent?.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
 const lines:{text:string;left:number;right:number;top:number;bottom:number}[]=[];
 const range=document.createRange();let node:Node|null;
 while((node=walker.nextNode())){
  const text=node.textContent??'';
  // Segment into graphemes so CJK wrapping, combining marks and emoji are measured correctly.
  const segments=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),s=>({text:s.segment,index:s.index})):Array.from(text.matchAll(/./gu),m=>({text:m[0],index:m.index??0}));
  for(const part of segments){
   range.setStart(node,part.index);range.setEnd(node,part.index+part.text.length);const r=range.getBoundingClientRect();if(r.height<=0)continue;
   const line=lines.find(l=>Math.abs(l.top-r.top)<Math.max(2,r.height*.28));
   if(line){line.text+=part.text;line.left=Math.min(line.left,r.left);line.right=Math.max(line.right,r.right);line.top=Math.min(line.top,r.top);line.bottom=Math.max(line.bottom,r.bottom);}
   else lines.push({text:part.text,left:r.left,right:r.right,top:r.top,bottom:r.bottom});
  }
 }
 return lines.filter(l=>l.text.trim()&&l.right-l.left>2).map(l=>({text:l.text,rect:new DOMRect(l.left,l.top,l.right-l.left,l.bottom-l.top)}));
}
