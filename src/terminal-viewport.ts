/** All fixed terminal states share the layout-to-visual viewport mapping.
 * A keyboard can resize AND pan the visual viewport independently on iOS. */
export function terminalViewport(){
 const v=window.visualViewport;
 const height=v?.height??innerHeight,top=v?.offsetTop??0;
 const bottom=Math.max(0,innerHeight-height-top);
 return {height,top,bottom};
}
export function syncTerminalViewport(){
 const viewport=terminalViewport(),root=document.documentElement;
 root.style.setProperty('--terminal-viewport-bottom',viewport.bottom+'px');
 root.style.setProperty('--app-viewport-height',viewport.height+'px');
 return viewport;
}
