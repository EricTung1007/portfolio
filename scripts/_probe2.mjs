import {chromium} from 'playwright';
const base='http://127.0.0.1:4173/portfolio/';
const b=await chromium.launch();
async function cmd(p,t){await p.locator('.footer-prompt').click();const i=p.locator('.hidden-shell input');await i.fill(t);await i.press('Enter');}
for(const mode of ['gravity enabled','billiards','disassemble']){
 const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto(base);await p.locator('.portrait').waitFor();await p.waitForTimeout(3000);
 await cmd(p,mode);await p.waitForTimeout(mode==='gravity enabled'?4000:3500);
 const tag=mode.split(' ')[0];
 await p.screenshot({path:`/tmp/p_${tag}_a.png`});
 const btn=p.getByRole('button',{name:/Switch theme/});
 console.log(tag,'theme btn visible', await btn.count(), await btn.first().isVisible().catch(()=>false));
 await p.evaluate(()=>{document.documentElement.dataset.theme='dark'});
 await p.waitForTimeout(100);await p.screenshot({path:`/tmp/p_${tag}_b.png`});
 await p.waitForTimeout(900);await p.screenshot({path:`/tmp/p_${tag}_c.png`});
 await p.close();
}
await b.close();
