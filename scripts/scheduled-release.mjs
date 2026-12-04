import {readdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const manifestURL='https://erictung1007.github.io/portfolio/publication-build.json';

// Conservative: even a draft or translation date can trigger an extra build.
// Never skip when the deployed stamp cannot be trusted.
export function releaseDate(source) {
  const header=source.replace(/\r\n?/g,'\n').match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1];
  if(!header)return null;
  const value=header.match(/^publish_on:[ \t]*(.*)$/m)?.[1]?.trim().replace(/^(['"])(.*)\1$/,'$2');
  return datePattern.test(value??'')?value:null;
}
export function shouldDeploy(previous,sha,today,dates) {
  if(!/^[a-f0-9]{40}$/i.test(sha)||!datePattern.test(today))return true;
  if(!previous||previous.commit!==sha||!datePattern.test(previous.date??'')||previous.date>today)return true;
  return dates.some(d=>d>previous.date&&d<=today);
}
function scheduledDates() {
  return ['content/posts','content/posts/zh'].flatMap(dir=>readdirSync(dir,{withFileTypes:true})
    .filter(f=>f.isFile()&&f.name.endsWith('.md')).map(f=>releaseDate(readFileSync(join(dir,f.name),'utf8'))).filter(Boolean));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const today=new Date().toISOString().slice(0,10),sha=process.env.GITHUB_SHA??'';
  if(process.argv[2]==='check'){
    let deploy=true;
    if(process.env.GITHUB_EVENT_NAME==='schedule'){
      try{
        const response=await fetch(manifestURL+'?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw Error('HTTP '+response.status);
        deploy=shouldDeploy(await response.json(),sha,today,scheduledDates());
      }catch(error){console.warn('Cannot confirm published state; deploying:',error.message);}
    }
    console.log(deploy?'Deployment required':'No new scheduled publication or commit');
    if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'deploy='+deploy+'\ndate='+today+'\n');
  }else if(process.argv[2]==='stamp'){
    const date=process.env.PUBLICATION_BUILD_DATE;
    if(!datePattern.test(date??'')||!/^[a-f0-9]{40}$/i.test(sha))throw Error('Missing deployment stamp inputs');
    writeFileSync('dist/publication-build.json',JSON.stringify({commit:sha,date})+'\n');
  }else throw Error('Expected check or stamp');
}
