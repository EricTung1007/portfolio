import {memo,useEffect,useRef} from 'react';
import {renderMarkdown} from './markdown.js';
export const ArticleBody=memo(function ArticleBody({body,lang}:{body:string;lang:'en'|'zh'}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const zh=lang==='zh',cleanups:(()=>void)[]=[];
  for(const pre of node.querySelectorAll('pre')){
   const code=pre.querySelector('code');if(!code)continue;
   const button=document.createElement('button');button.type='button';button.className='code-copy';button.textContent='[copy]';button.setAttribute('aria-label',zh?'複製程式碼':'Copy code');button.textContent=zh?'[複製]':'[copy]';
   const label=button.textContent;let timer=0,disposed=false;
   const copy=async()=>{try{await navigator.clipboard.writeText(code.textContent??'');if(disposed)return;button.textContent='[+]';button.dataset.copyState='success';button.setAttribute('aria-label',zh?'已複製程式碼':'Code copied');}catch{if(disposed)return;button.textContent='[!]';button.dataset.copyState='error';button.setAttribute('aria-label',zh?'複製失敗':'Copy failed');}clearTimeout(timer);timer=window.setTimeout(()=>{button.textContent=label;button.removeAttribute('data-copy-state');button.setAttribute('aria-label',zh?'複製程式碼':'Copy code');},1800);};
   // Keep the button outside the scrolling code surface; it stays under the pointer.
   const shell=document.createElement('div');shell.className='code-shell';pre.before(shell);shell.append(pre,button);button.addEventListener('click',copy);
   cleanups.push(()=>{disposed=true;clearTimeout(timer);button.removeEventListener('click',copy);shell.before(pre);shell.remove();});
  }
  for(const wrap of node.querySelectorAll<HTMLElement>('.post-table-wrap')){
   const shell=wrap.parentElement;if(!shell)continue;
   const update=()=>{const max=wrap.scrollWidth-wrap.clientWidth;const left=Math.max(0,wrap.scrollLeft);shell.dataset.edgeLeft=String(left>2);shell.dataset.edgeRight=String(max-left>2);wrap.tabIndex=max>2?0:-1;};
   wrap.setAttribute('aria-label',zh?'表格（可水平捲動）':'Table (horizontal scrolling)');wrap.setAttribute('role','region');
   wrap.addEventListener('scroll',update,{passive:true});const observer=new ResizeObserver(update);observer.observe(wrap);const table=wrap.querySelector('table');if(table)observer.observe(table);update();
   cleanups.push(()=>{wrap.removeEventListener('scroll',update);observer.disconnect();});
  }
  return()=>cleanups.forEach(fn=>fn());
 },[body,lang]);
 return <div ref={root} className="article-body" dangerouslySetInnerHTML={{__html:renderMarkdown(body)}}/>;
});
