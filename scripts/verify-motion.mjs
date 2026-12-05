import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4175/beauty-of-joseon/';
await mkdir('test-results/motion',{recursive:true});
const reports=[];
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
try{
for(const width of [375,393,430]){
const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
await page.goto(url);
await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
const hero=page.locator('[data-video-slot="hero"]');
if(name==='webkit'){
await page.waitForFunction(()=>{const v=document.querySelector('[data-video-slot="hero"]');return v.error||v.currentTime>.1;});
const codec=await hero.evaluate(v=>v.error?.code);
if(codec===4){
await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true',{timeout:3500});
await page.emulateMedia({reducedMotion:'reduce'});
await expect(page.locator('#routine')).not.toHaveClass(/scrub-active/);
reports.push({browser:name,width,decode:'unsupported by this Windows WebKit build',fallback:'passed'});
console.log(`${name} ${width}px: MP4 decoder unavailable; error fallback and reduced motion passed`);
await page.close();continue;
}
}
await page.waitForFunction(()=>document.querySelector('[data-video-slot="hero"]').currentTime>.1);
const start=await hero.evaluate(v=>v.currentTime);
if(start<3)await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','false');
await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true',{timeout:7000});
const reveal=await hero.evaluate(v=>v.currentTime);
assert(reveal>=3.4&&reveal<4.5,`${name}: reveal at ${reveal}`);
// Let the entrance transition settle before Playwright scrolls its moving
// target into view; a real pointer tap does not perform that auto-scroll.
await page.waitForTimeout(650);
const before=await page.evaluate(()=>scrollY);
await page.locator('.hero-cta').click();
await expect(page.locator('.flow-cart .quantity output')).toHaveText('1');
assert.equal(await page.evaluate(()=>scrollY),before);
await page.keyboard.press('Escape');
await page.locator('.hero-cta').click();
await expect(page.locator('.flow-cart .quantity output')).toHaveText('1');
await page.locator('.flow-cart .quantity button').last().click();
await page.keyboard.press('Escape');
await page.locator('.hero-cta').click();
await expect(page.locator('.flow-cart .quantity output')).toHaveText('2');
await page.keyboard.press('Escape');
await page.waitForFunction(()=>{const v=document.querySelector('[data-video-slot="hero"]');return v.ended&&v.paused;},null,{timeout:20000});
const data=await page.locator('#routine').evaluate(el=>({top:el.getBoundingClientRect().top+scrollY,travel:parseFloat(getComputedStyle(el).getPropertyValue('--routine-travel'))}));
const media=page.locator('[data-video-slot="routine"]');
await media.evaluate(v=>{v.dataset.loads='0';v.addEventListener('loadstart',()=>v.dataset.loads=String(+v.dataset.loads+1));});
const frames=[];
for(const progress of [0,.25,.5,.75,1,.66,.33,0]){
await page.evaluate(y=>scrollTo(0,y),data.top+data.travel*progress);
await page.waitForFunction(p=>{const v=document.querySelector('[data-video-slot="routine"]');return v.duration>0&&!v.seeking&&Math.abs(v.currentTime-p*(v.duration-.04))<.15;},progress,{timeout:20000});
const state=await media.evaluate(v=>({time:v.currentTime,duration:v.duration,paused:v.paused,autoplay:v.autoplay,loop:v.loop,loads:v.dataset.loads}));
assert(state.paused&&!state.autoplay&&!state.loop&&state.loads==='0');frames.push({progress,...state});
if(progress===.75&&width===393)await page.screenshot({path:`test-results/motion/${name}-pinned-393.png`});
}
await page.waitForTimeout(300);
assert((await media.evaluate(v=>v.currentTime))<.15);
const captions=await page.locator('.routine-step p').evaluateAll(nodes=>nodes.map(el=>{const board=el.closest('.routine-composition').getBoundingClientRect();return Math.round((el.getBoundingClientRect().y-board.y)/(board.height/990));}));
assert.deepEqual(captions,[323,600,890]);
await page.evaluate(y=>scrollTo(0,y),data.top+data.travel);
await page.waitForFunction(()=>{const v=document.querySelector('[data-video-slot="routine"]');return !v.seeking&&v.currentTime>v.duration-.2;});
if(width===393)await page.locator('.routine-pin').screenshot({path:`test-results/motion/${name}-final-393.png`});
await page.emulateMedia({reducedMotion:'reduce'});
await expect(page.locator('#routine')).not.toHaveClass(/scrub-active/);
await expect(media).not.toHaveAttribute('src');
assert.equal(await page.locator('#routine').evaluate(el=>el.getBoundingClientRect().height),990);
reports.push({browser:name,width,reveal,frames,captions});console.log(`${name} ${width}px: reveal, no duplicate cart, forward/reverse scrub, pause and reduced motion passed`);
await page.close();
}
const failure=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'no-preference'});
await failure.route('**/*kling_20261206*',route=>route.abort());
await failure.goto(url);
await expect(failure.locator('.hero')).toHaveAttribute('data-hero-visible','true',{timeout:3500});
await failure.close();
}finally{await browser.close();}
}
await writeFile('test-results/motion/results.json',JSON.stringify(reports,null,2));
