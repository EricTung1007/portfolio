import {webkit} from 'playwright';
const base='http://127.0.0.1:4173/portfolio/';
const [,, variant, css]=process.argv;
const browser=await webkit.launch({headless:true});
const page=await browser.newPage({viewport:{width:390,height:740},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
let crashed=false;page.on('crash',()=>{crashed=true;});
const t0=Date.now();let n=0;
try{
 await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
 if(css)await page.addStyleTag({content:css});
 const go=async(hash,view)=>{await page.evaluate(h=>{location.hash=h;},hash);await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,view,{timeout:40000});};
 await go('#/weekly','weekly');const article=await page.locator('.post-row').first().getAttribute('href');
 const routes=[['#/portfolio','home'],['#/chat','chat'],['#/weekly','weekly'],[article,'post:'+decodeURIComponent(article.slice(10))],['#/writing/.answer','post:.answer'],['#/writing/.dream','post:.dream']];
 while(Date.now()-t0<75000){await go(...routes[n%routes.length]);n++;}
 console.log('VARIANT',variant,'SURVIVED',n,'transitions in',((Date.now()-t0)/1000).toFixed(0)+'s');
}catch(e){console.log('VARIANT',variant,crashed?'CRASH':'ERROR '+e.message.split('\n')[0].slice(0,80),'after',n,'transitions',((Date.now()-t0)/1000).toFixed(0)+'s');}
await browser.close().catch(()=>{});
