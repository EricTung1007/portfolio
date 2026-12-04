// Read-only virtual paths. Paths are names in this portfolio, never OS paths.
export const HOME='~';
export const folders=['~','~/projects','~/experience','~/research','~/weekly','~/.eggs'];
export function resolvePath(input:string,cwd=HOME){
 const path=input.trim(),base=path.startsWith('/')||path.startsWith('~')?[]:cwd.replace(/^~\/?/,'').split('/').filter(Boolean);
 for(const part of path.replace(/^~\/?/,'').split('/')){if(!part||part==='.')continue;if(part==='..')base.pop();else base.push(part);}
 return '~'+(base.length?'/'+base.join('/'):'');
}
// Bounded LCS line comparison; an insertion must not mark every later line changed.
export function lineDiff(before:string,after:string){
 const a=before.split('\n'),b=after.split('\n');
 if(a.length*b.length>1_000_000)return 'diff: inputs too large';
 const n=b.length+1,d=new Uint32Array((a.length+1)*n);
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)d[i*n+j]=a[i]===b[j]?1+d[(i+1)*n+j+1]:Math.max(d[(i+1)*n+j],d[i*n+j+1]);
 let i=0,j=0;const out:string[]=[];
 while(i<a.length||j<b.length){if(i<a.length&&j<b.length&&a[i]===b[j]){i++;j++;}
 else if(i<a.length&&(j===b.length||d[(i+1)*n+j]>=d[i*n+j+1]))out.push('- '+a[i++]);else out.push('+ '+b[j++]);}
 return out.join('\n');
}
