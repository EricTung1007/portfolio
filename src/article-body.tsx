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
   const shell=document.createElement('div');shell.className='code-shell';pre.before(shell);shell.append(pre,button);
   const count=(code.textContent??'').split('\n').length,info=document.createElement('span');info.className='code-info';info.textContent=(Array.from(code.classList).find(c=>c.startsWith('language-'))?.slice(9)||'text')+' · '+count+' '+(zh?'行':'lines');shell.prepend(info);
   const numbers=document.createElement('div');numbers.className='code-lines';numbers.setAttribute('aria-hidden','true');numbers.textContent=Array.from({length:count},(_,i)=>i+1).join('\n');pre.prepend(numbers);
   let expand:HTMLButtonElement|null=null;if(count>24){shell.dataset.collapsed='true';expand=document.createElement('button');expand.type='button';expand.className='code-expand';expand.textContent=zh?'展開程式碼':'expand code';expand.setAttribute('aria-expanded','false');expand.onclick=()=>{const collapsed=shell.dataset.collapsed==='true';shell.dataset.collapsed=String(!collapsed);expand!.setAttribute('aria-expanded',String(collapsed));expand!.textContent=collapsed?(zh?'收合程式碼':'collapse code'):(zh?'展開程式碼':'expand code');};shell.append(expand);}button.addEventListener('click',copy);
   cleanups.push(()=>{disposed=true;clearTimeout(timer);button.removeEventListener('click',copy);numbers.remove();shell.before(pre);shell.remove();});
  }
  for(const wrap of node.querySelectorAll<HTMLElement>('.post-table-wrap')){
   const shell=wrap.parentElement;if(!shell)continue;
   const update=()=>{const max=wrap.scrollWidth-wrap.clientWidth;const left=Math.max(0,wrap.scrollLeft);shell.dataset.edgeLeft=String(left>2);shell.dataset.edgeRight=String(max-left>2);wrap.tabIndex=max>2?0:-1;};
   wrap.setAttribute('aria-label',zh?'資料表':'Data table');wrap.setAttribute('role','region');
   wrap.addEventListener('scroll',update,{passive:true});const observer=new ResizeObserver(update);observer.observe(wrap);const table=wrap.querySelector('table');if(table)observer.observe(table);update();
   cleanups.push(()=>{wrap.removeEventListener('scroll',update);observer.disconnect();});
  }
  return()=>cleanups.forEach(fn=>fn());
 },[body,lang]);
 return <div ref={root} className="article-body" dangerouslySetInnerHTML={{__html:renderMarkdown(body)}}/>;
});
