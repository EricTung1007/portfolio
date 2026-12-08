// 0x2A is the way in; 42 is the reward. The 42 scene holds no link back to 0x2A, and a visitor can stumble into 0x2A from the places a curious
// visitor already looks: the ball's own 42 reading, the grep line, the address bar and the shell.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,width,height,mobile] of [['desktop',1440,900,false],['phone',390,740,true]]){
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
  const page=await context.newPage();
  const bits=await page.evaluate(()=>0).catch(()=>0);void bits;
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  const open=async hash=>{await page.goto(base+hash);await page.reload();await page.locator('.portrait,.writing,.hidden-answer').first().waitFor();};
  // 1. The 42 scene has no way to 0x2A.
  await open('');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'})));
  await page.locator('.forty-two-canvas').waitFor();
  assert.equal(await page.locator('.secret-scene a[href*=".answer"], .secret-scene a:has-text("0x2A")').count(),0,name+': no 0x2A link inside the 42 scene');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.secret-scene'),null,{timeout:9000});
  // 2. Address bar words reach the byte.
  for(const route of ['#/0x2a','#/42','#/answer','#/2A/']){
   await page.evaluate(h=>{location.hash=h;},route);await page.locator('.byte-lattice').waitFor({timeout:6000});
   assert.equal(await page.locator('.hidden-answer').count(),1,name+': '+route+' opens the byte');
   await page.evaluate(()=>{location.hash='#/weekly';});await page.locator('.search-line').waitFor();
  }
  // 3. The grep line finds it by the words a visitor would use, and still finds nothing for other words.
  await page.waitForFunction(()=>!document.documentElement.dataset.routeTransition);
  const search=page.getByRole('searchbox').first();
  for(const q of ['0x2a','2A','42','101010','answer','byte','位元','答案']){
   await search.fill(q);await page.locator('.hidden-result').waitFor({timeout:4000}).catch(()=>assert.fail(name+': no byte for "'+q+'"'));assert.equal(await page.locator('.hidden-result').count(),1,name+': search "'+q+'" shows the byte');
   assert.match(await page.locator('.search-count').textContent(),/^[1-9]/);
  }
  await search.fill('0x2a1');await page.waitForTimeout(300);assert.equal(await page.locator('.hidden-result').count(),0,name+': an almost-match shows nothing');
  // 4. An idle grep line offers the word in the field. Tab takes it.
  // A visitor who has already opened the byte is not nudged again.
  await search.fill('');
  if(!mobile){await page.waitForTimeout(8600);assert.notEqual(await search.getAttribute('placeholder'),'0x2a',name+': no suggestion after the byte was found');}
  await page.evaluate(()=>localStorage.removeItem('eric_eggs_v1'));await page.evaluate(()=>{location.hash='#/home';});await page.locator('.portrait').waitFor();await page.evaluate(()=>{location.hash='#/weekly';});await page.locator('.search-line').waitFor();
  await page.waitForFunction(()=>document.querySelector('.search-line input')?.getAttribute('placeholder')==='0x2a',null,{timeout:12000});
  if(!mobile){await search.focus();await page.keyboard.press('Tab');assert.equal(await search.inputValue(),'0x2a',name+': Tab takes the suggestion');assert.equal(await page.locator('.hidden-result').count(),1);}
  else{await search.fill('x');await search.fill('');assert.notEqual(await search.getAttribute('placeholder'),'0x2a',name+': typing resets the suggestion timer');}
  // 5. The shell answers an arithmetic question about the byte and points at the file.
  await page.evaluate(()=>{location.hash='#/home';});await page.locator('.portrait').waitFor();
  await page.locator('.footer-prompt').click();const terminal=page.locator('.hidden-shell input');
  for(const [cmd,out] of [['echo $((0x2A))',/^42/],['printf %x 42',/^2a/],['echo 0x2A',/^42/]]){
   await terminal.fill(cmd);await terminal.press('Enter');
   await page.locator('.shell-response pre:not(.shell-command)').last().waitFor();assert.match(await page.locator('.shell-response pre:not(.shell-command)').last().textContent(),out,name+': '+cmd);
   assert.equal(await page.locator('.shell-response a[href="#/writing/.answer"]').last().count(),1,name+': '+cmd+' links to the file');
  }
  // 6. A 42 reading on the ball turns its hex line into a way in. (The ball is handed a 42 reading the way a returning visitor's ball is.)
  await open('');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-ball-restored',{detail:{q:[0,0,0,1],spin:[0,0,0],answer:20}})));
  // The ball is a quiet backdrop at the top of Home and becomes the live oracle at its upright stop.
  await page.evaluate(()=>scrollTo(0,+document.querySelector('.persistent-ball').dataset.uprightAt));await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false',null,{timeout:6000});
  const link=page.locator('.ball-help a.ball-byte');await link.waitFor({timeout:8000});
  assert.equal((await link.textContent()).trim(),'0x2A · 101010');
  const before=await link.evaluate(el=>getComputedStyle(el).color);await link.hover();await page.waitForTimeout(300);
  if(!mobile)assert.notEqual(await link.evaluate(el=>getComputedStyle(el).color),before,name+': the line lights on hover');
  await link.focus();assert.equal(await link.evaluate(el=>document.activeElement===el),true);
  await link.click();await page.locator('.byte-lattice').waitFor({timeout:8000});
  console.log('PASS',name,'0x2A entrances');
 }finally{await browser.close();}
}
