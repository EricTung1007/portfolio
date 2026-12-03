export class AnswerFilter {
 private pending='';
 private thinking=false;
 push(text:string):string{
  this.pending+=text;let visible='';
  const tags=['<think>','</think>'];
  while(this.pending){
   const lower=this.pending.toLowerCase();
   const positions=tags.map(tag=>lower.indexOf(tag));
   const first=positions.reduce((a,b)=>a<0?b:b<0?a:Math.min(a,b),-1);
   if(first>=0){
    if(!this.thinking)visible+=this.pending.slice(0,first);
    const opening=positions[0]===first;
    this.thinking=opening;
    this.pending=this.pending.slice(first+tags[opening?0:1].length);
    continue;
   }
   let hold=0;
   for(const tag of tags)for(let n=1;n<tag.length;n++)if(lower.endsWith(tag.slice(0,n)))hold=Math.max(hold,n);
   if(!this.thinking)visible+=this.pending.slice(0,this.pending.length-hold);
   this.pending=this.pending.slice(this.pending.length-hold);
   break;
  }
  return visible;
 }
 finish(){this.pending='';return '';}
}
