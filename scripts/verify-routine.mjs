import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
await mkdir('test-results/routine',{recursive:true});
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const width of process.env.TEST_FALLBACK_ONLY?[]:[320,393,430]){
   const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
   const frames=[],errors=[];
   page.on('request',r=>{if(/routine-sequence.*\/frame-|videos\/routine.*\.mp4/.test(r.url()))frames.push(r.url());});
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
   await expect(page.locator('#routine')).toHaveAttribute('data-motion','ready');
   await expect(page.locator('#ingredients')).toHaveClass(/ingredients-motion/);
   const section=page.locator('#routine');
   const bounds=await section.evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top+scrollY,height:r.height,start:r.top+scrollY-innerHeight*.85,end:r.bottom+scrollY-innerHeight*.75};});
   assert(Math.abs(bounds.height-990*Math.min(1,width/393))<1);
   const state=()=>section.evaluate(el=>({
    art:[...el.querySelectorAll('.routine-illustration')].map(n=>({opacity:+getComputedStyle(n).opacity,mask:n.style.getPropertyValue('--pigment-position')})),
    captions:[...el.querySelectorAll('.routine-step p')].map(n=>+getComputedStyle(n).opacity),
    lines:[...el.querySelectorAll('.routine-line path')].map(n=>parseFloat(getComputedStyle(n).strokeDashoffset)),
   }));
   const jump=async p=>{await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start+(bounds.end-bounds.start)*p);await page.waitForTimeout(100);return state();};
   const snapshots=[];
   for(const p of [0,.15,.35,.5,.7,.85,1])snapshots.push(await jump(p));
   for(let i=0;i<3;i++){
    assert(snapshots[0].art[i].opacity<.05);assert(snapshots.at(-1).art[i].opacity>.99);
    assert(snapshots.at(-1).captions[i]>.99);
   }
   assert(snapshots[2].art[0].opacity>.99&&snapshots[2].art[1].opacity<.05);
   assert(snapshots[4].art[1].opacity>.99&&snapshots[4].art[2].opacity<.05);
   assert(snapshots[2].lines[0]>0&&snapshots[2].lines[0]<snapshots[0].lines[0]);
   assert(snapshots[4].lines[1]>0&&snapshots[4].lines[1]<snapshots[0].lines[1]);
   for(const p of [.85,.5,.15,0]){
    const actual=await jump(p),expected=snapshots[[0,.15,.35,.5,.7,.85,1].indexOf(p)];
    actual.art.forEach((value,i)=>assert(Math.abs(value.opacity-expected.art[i].opacity)<.03));
   }
   const stopped=await state();await page.waitForTimeout(200);assert.deepEqual(await state(),stopped);
   await jump(1);
   await expect(section.locator('canvas,video,.pin-spacer')).toHaveCount(0);
   await expect(section.locator('.routine-illustration')).toHaveCount(3);
   assert(await section.locator('.routine-illustration').evaluateAll(nodes=>nodes.every(n=>n.complete&&n.naturalWidth>0)));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(Math.abs((await section.boundingBox()).height-bounds.height)<1);
   assert.equal(frames.length,0);assert.deepEqual(errors,[]);
   if(width===393){await page.emulateMedia({reducedMotion:'reduce'});await section.screenshot({path:`test-results/routine/${name}-static.png`});}
   await page.close();console.log(`${name} ${width}px: masks, captions, paths, reverse/freeze, stable layout, no Canvas/video/frame requests passed`);
  }
  for(const mode of ['reduce','nojs','no-mask','gsap-failure']){
   const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:mode==='reduce'?'reduce':'no-preference',javaScriptEnabled:mode!=='nojs'});
   if(mode==='no-mask')await page.addInitScript(()=>{const original=CSS.supports.bind(CSS);CSS.supports=(...args)=>args[0].includes('mask-image')?false:original(...args);});
   if(mode==='gsap-failure')await page.route('**/*.js',async route=>{
    const response=await route.fetch();const body=await response.text();
    if(body.includes('ScrollTrigger')&&!body.includes('routine-illustrations'))await route.abort();else await route.fulfill({response,body});
   });
   await page.goto(url);
   for(const image of await page.locator('.routine-illustration').all()){
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate(n=>n.complete&&n.naturalWidth>0)).toBeTruthy();
   }
   await page.locator('#reviews').scrollIntoViewIfNeeded();await page.waitForTimeout(200);
   if(mode==='gsap-failure')await expect(page.locator('#routine')).not.toHaveAttribute('data-motion','ready');
   assert(await page.locator('.routine-illustration').evaluateAll(nodes=>nodes.every(n=>n.complete&&n.naturalWidth>0&&+getComputedStyle(n).opacity>.99)),`${name} ${mode}: illustration fallback`);
   assert(await page.locator('.routine-step p').evaluateAll(nodes=>nodes.every(n=>+getComputedStyle(n).opacity>.99)));
   await expect(page.locator('#routine canvas,#routine video,#routine .pin-spacer')).toHaveCount(0);
   await page.close();
  }
  console.log(`${name}: reduced motion, no JS, no mask and GSAP failure static fallbacks passed`);
 }finally{await browser.close();}
}
