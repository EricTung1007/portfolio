let at=-1e9,value=0;
/** Bottom edge of what the visitor can actually see: the top of the docked terminal (or of its open log), else the viewport bottom. */
export function usableBottom():number{
 const now=performance.now();if(now-at<8)return value;at=now;
 const vv=window.visualViewport;value=vv?vv.offsetTop+vv.height:innerHeight;
 const dock=document.querySelector<HTMLElement>('.site-footer');
 if(dock&&!document.documentElement.dataset.gravity&&getComputedStyle(dock).position==='fixed'){
  let top=dock.getBoundingClientRect().top;
  const log=dock.querySelector<HTMLElement>('.footer-terminal[data-panel=open] .gravity-transcript');
  if(log)top=Math.min(top,log.getBoundingClientRect().top);
  if(top>0&&top<value)value=top;
 }
 return value;
}
