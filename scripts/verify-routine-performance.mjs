import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
await page.addInitScript(()=>{
 window.writes=0;window.reads=0;
 for(const key of ['width','height']){
 const descriptor=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key);
 Object.defineProperty(HTMLCanvasElement.prototype,key,{...descriptor,set(value){if(this.classList.contains('routine-canvas'))window.writes++;descriptor.set.call(this,value);}});
 }
 const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'clientWidth');
 Object.defineProperty(Element.prototype,'clientWidth',{...descriptor,get(){if(this.classList.contains('routine-canvas'))window.reads++;return descriptor.get.call(this);}});
});
try{
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/');
 await page.addStyleTag({content:'.routine-viewport-measure{height:740px!important}.routine-media-plane{height:var(--probe-height,740px)!important}'});
 await page.waitForFunction(()=>document.querySelector('#routine').dataset.scrollEnd);
 await page.evaluate(()=>{const el=document.querySelector('#routine');scrollTo({top:(+el.dataset.scrollStart + +el.dataset.scrollEnd)/2,behavior:'instant'});});
 await page.waitForFunction(()=>document.querySelector('#routine').dataset.sequenceState==='ready');
 await page.waitForTimeout(200);
 await page.evaluate(()=>window.writes=0);
 for(let height=748;height<=852;height+=8){await page.evaluate(h=>document.querySelector('#routine').style.setProperty('--probe-height',`${h}px`),height);await page.waitForTimeout(40);}
 const metrics=await page.evaluate(()=>({bufferDimensionWrites:writes,canvasLayoutReads:reads,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]}));
 assert.equal(metrics.bufferDimensionWrites,0,'Toolbar movement reallocates the Canvas buffer');
 const manifest=JSON.parse(await (await import('node:fs/promises')).readFile('src/lib/routine-sequence.json','utf8'));
 for(const progress of [.1,.9,.2,.8,.3,.7]){
   await page.evaluate(p=>{const el=document.querySelector('#routine');scrollTo({top:+el.dataset.scrollStart+(+el.dataset.scrollEnd-+el.dataset.scrollStart)*p,behavior:'instant'});},progress);
   await page.waitForTimeout(10);
   assert(await page.locator('.routine-canvas').evaluate(el=>+el.dataset.cached<=6&&+el.dataset.pending<=2&&+el.dataset.decoding<=1&&+el.dataset.compressedBytes<=1024*1024&&el.dataset.frame!==undefined),'Rapid scrolling exceeded the cache/queue limit or cleared the frame');
 }
 await page.waitForFunction(index=>{const el=document.querySelector('.routine-canvas');return +el.dataset.target===index&&el.dataset.frame===el.dataset.target;},Math.round(.7*(manifest.frameCount-1)));
 const stopped=await page.locator('.routine-canvas').getAttribute('data-frame');await page.waitForTimeout(250);
 assert.equal(await page.locator('.routine-canvas').getAttribute('data-frame'),stopped);
 console.log(metrics);
}finally{await browser.close();}
