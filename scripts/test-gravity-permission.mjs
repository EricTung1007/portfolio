import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
 for(const result of ['granted','denied','retry']){
  const page=await browser.newPage({viewport:{width:390,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await page.addInitScript(result=>{
   window.permissionCalls=0;window.permissionActivation=[];
   const api=window.DeviceOrientationEvent??(window.DeviceOrientationEvent=class extends Event{});
   Object.defineProperty(api,'requestPermission',{configurable:true,value:()=>{
    window.permissionCalls++;window.permissionActivation.push(navigator.userActivation?.isActive??null);
    if(result==='retry'&&window.permissionCalls===1)return Promise.reject(new DOMException('Needs activation','NotAllowedError'));
    return Promise.resolve(result==='denied'?'denied':'granted');
   }});
   window.emitTilt=()=>{const e=new Event('deviceorientation');Object.defineProperties(e,{beta:{value:45},gamma:{value:20}});window.dispatchEvent(e);};
  },result);
  await page.goto(base);await page.locator('.portrait').waitFor();
  const input=page.locator('.hidden-shell input');await input.fill('gravity enabled');await input.press('Enter');
  const world=page.locator('.gravity-world'),button=page.getByRole('button',{name:'Control gravity by tilting the phone'});
  await world.waitFor();assert.equal(await page.evaluate(()=>window.permissionCalls),1,'automatic request on entry');
  const activation=await page.evaluate(()=>window.permissionActivation[0]);if(activation!==null)assert.equal(activation,true,'permission requested during activating gesture');
  if(result==='retry'){await page.waitForFunction(()=>document.querySelector('.gravity-bar button[data-state=retry]'));await button.tap();}
  if(result==='denied'){await page.waitForFunction(()=>document.querySelector('.gravity-bar button[data-state=denied]'));assert.equal(await button.getAttribute('aria-pressed'),'false');}
  else{
   await page.waitForFunction(()=>document.querySelector('.gravity-bar button[data-state=on]'));await page.evaluate(()=>{for(let i=0;i<20;i++)window.emitTilt();});
   await page.waitForFunction(()=>Math.abs(Number(document.querySelector('.gravity-world').dataset.gravityX))>50);
   assert.equal(await button.getAttribute('aria-pressed'),'true');
  }
  const count=await page.evaluate(()=>window.permissionCalls);
  await page.getByRole('combobox',{name:'Gravity mode'}).selectOption('moon');
  assert.equal(await page.evaluate(()=>window.permissionCalls),count,'mode switch never re-prompts');
  await page.getByRole('button',{name:'Reset page',exact:true}).tap();await world.waitFor({state:'detached'});
  await page.evaluate(()=>window.emitTilt());assert.equal(await page.locator('html').getAttribute('data-gravity'),null);
  await page.close();
 }
 console.log('PASS '+name+': automatic sensor request, denial, activation retry and mode continuity');
 }finally{await browser.close();}
}
