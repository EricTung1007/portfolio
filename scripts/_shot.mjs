import {chromium} from 'playwright';
const base='http://127.0.0.1:4173/portfolio/';
const [,, name='desktop', w='1440', h='900', shots='1500,3800,5500']=process.argv;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:+w,height:+h},isMobile:+w<500,hasTouch:+w<500,reducedMotion:'no-preference',deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
await page.evaluate(d=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:d})),process.env.SCENE||'disassemble');
await page.locator(process.env.CANVAS||'.split-canvas').waitFor();
let t0=Date.now();
for(const t of shots.split(',').map(Number)){await page.waitForTimeout(Math.max(0,t-(Date.now()-t0)));await page.screenshot({path:`/tmp/shot-${name}-${t}.png`});}
console.log(errors);
await browser.close();
