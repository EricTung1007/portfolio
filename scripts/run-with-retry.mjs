// Runs one browser test script. A WebKit page on the CI runner sometimes hangs and is killed
// ("Target page, context or browser has been closed", or a 30 s wait that never ends). That is an
// infrastructure failure, so only those signatures are retried. An assertion failure, or a script
// that fails the same way on every attempt, still fails the job.
import {spawn} from 'node:child_process';
const [script,...args]=process.argv.slice(2);
const attempts=Number(process.env.RETRY_ATTEMPTS||5);
const infrastructure=/Target page, context or browser has been closed|Target crashed|Page crashed|browserType\.launch|Timeout \d+ms exceeded/;
const assertion=/AssertionError/;
function run(){return new Promise(resolve=>{
 const child=spawn(process.execPath,[script,...args],{stdio:['inherit','pipe','pipe']});let out='';
 const take=chunk=>{out+=chunk;};child.stdout.on('data',d=>{process.stdout.write(d);take(d);});child.stderr.on('data',d=>{process.stderr.write(d);take(d);});
 child.on('close',code=>resolve({code,out}));
});}
for(let i=1;i<=attempts;i++){
 const {code,out}=await run();
 if(code===0){if(i>1)console.log(`RETRY ${script}: passed on attempt ${i}`);process.exit(0);}
 if(assertion.test(out)||!infrastructure.test(out)){console.log(`RETRY ${script}: failed on attempt ${i} with a real failure; not retrying`);process.exit(code||1);}
 console.log(`RETRY ${script}: attempt ${i} of ${attempts} lost the browser page; running it again`);
}
console.log(`RETRY ${script}: the browser page was lost on all ${attempts} attempts`);process.exit(1);
