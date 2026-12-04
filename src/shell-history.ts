// Command recall is tab-local, bounded, and independent of rendered output.
const key='eric_shell_history_v1';
export function loadHistory():string[]{try{const data=JSON.parse(sessionStorage.getItem(key)??'[]');return Array.isArray(data)?data.filter(v=>typeof v==='string'&&v.length<=4096).slice(-100):[];}catch{return [];}}
export function storeHistory(commands:string[]){try{sessionStorage.setItem(key,JSON.stringify(commands.slice(-100)));}catch{}}
export function reverseHistory(commands:string[],query:string,before=commands.length){for(let i=Math.min(before,commands.length)-1;i>=0;i--)if(commands[i].includes(query))return {index:i,value:commands[i]};return null;}
