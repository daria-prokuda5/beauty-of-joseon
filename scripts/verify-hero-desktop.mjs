import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,access} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/',dir='test-results/hero-split';
await mkdir(dir,{recursive:true});
for(const [name,type]of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const [width,height]of [[1024,900],[1280,900],[1440,900],[1920,900],...(name==='chrome'?[[1280,700],[1920,700]]:[])]){
   if(process.env.TEST_FALLBACKS_ONLY)continue;
   const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});const video=page.locator('.hero video');
   await expect(video).toHaveAttribute('data-video-variant','desktop');
   await expect(video).toHaveAttribute('src','/beauty-of-joseon/videos/Adobe Express 2026-12-07 00.57.43.mp4');
   assert.equal(await page.locator('.hero-cta').evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(150);
   await expect.poll(()=>page.locator('.hero h1').evaluate(el=>getComputedStyle(el).opacity),{timeout:1500}).toBe('1');
   await video.evaluate(v=>{window.heroVideo=v;window.heroLoads=0;v.addEventListener('loadstart',()=>window.heroLoads++);});
   if(name==='chrome')await expect.poll(()=>video.evaluate(v=>v.ended),{timeout:10000}).toBe(true);
   const data=await page.locator('.hero').evaluate(el=>{
    const box=n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};const left=el.querySelector('.hero-editorial'),right=el.querySelector('.hero-visual'),v=right.querySelector('video'),s=getComputedStyle(v),ls=getComputedStyle(left),cta=el.querySelector('.hero-cta'),h=el.querySelector('h1');
    return{hero:box(el),left:box(left),right:box(right),video:box(v),cta:box(cta),padding:parseFloat(ls.paddingLeft),background:ls.backgroundColor,gap:getComputedStyle(el).gap,clip:getComputedStyle(right).clipPath,radius:getComputedStyle(right).borderRadius,transform:s.transform,filter:s.filter,fit:s.objectFit,position:s.objectPosition,loop:v.loop,native:[v.videoWidth,v.videoHeight],time:v.currentTime,src:v.currentSrc,loads:window.heroLoads,headingAnimation:getComputedStyle(h).animationDuration,descriptionDelay:getComputedStyle(el.querySelector('.hero-description')).animationDelay,ctaAnimation:getComputedStyle(cta).animationName};
   });
   assert.equal(data.hero.w,width);assert.equal(data.hero.h,height-56);assert.equal(data.left.w,width/2);assert.equal(data.right.w,width/2);assert.equal(data.left.h,data.right.h);assert.equal(data.left.right,data.right.x);assert.equal(data.right.right,width);assert.equal(data.left.y,data.right.y);assert.deepEqual(data.video,data.right);
   assert.equal(data.background,'rgb(245, 235, 222)');assert.equal(data.gap,'0px');assert(data.padding>=48&&data.padding<=96);assert.equal(data.clip,'none');assert.equal(data.radius,'0px');assert.equal(data.transform,'none');assert.equal(data.filter,'none');assert.equal(data.fit,'cover');assert.equal(data.loop,false);assert(data.cta.bottom<=height&&data.cta.right<data.right.x);
   assert.equal(data.headingAnimation,'0.55s');assert.equal(data.descriptionDelay,'0.06s');assert.equal(data.ctaAnimation,'none');
   if(name==='chrome'){
    assert.deepEqual(data.native,[1782,1002]);const scale=Math.max(data.right.w/1782,data.right.h/1002),x=(data.right.w-1782*scale)*parseFloat(data.position)/100,y=data.right.h-1002*scale;
    assert(1000*scale+x>=0&&1465*scale+x<=data.right.w&&218*scale+y>=0&&994*scale+y<=data.right.h,'Final bottle cropped');
   }
   await page.evaluate(()=>document.activeElement?.blur());await page.screenshot({path:`${dir}/${name}-${width}-${height}.png`});await page.locator('.hero-ingredients').click();await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#ingredients');await page.waitForTimeout(600);await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   if(name==='chrome')assert(await video.evaluate((v,d)=>v===window.heroVideo&&v.currentTime===d.time&&window.heroLoads===d.loads,data));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await page.close();console.log(`${name} ${width}x${height}: equal panels, immediate text/CTA, full bottle, native final frame and purchase/navigation passed`);
  }
  for(const motion of ['reduce','no-preference']){
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:motion});if(motion==='no-preference')await page.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Blocked','NotAllowedError'));});await page.goto(url,{waitUntil:'domcontentloaded'});await expect(page.locator('.hero video')).toHaveAttribute('data-video-variant','desktop');await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();
   if(motion==='reduce'){await expect(page.locator('.hero video')).not.toHaveAttribute('src');assert.equal(await page.locator('.hero h1').evaluate(el=>getComputedStyle(el).animationName),'none');}
   await page.close();
  }
 }finally{await browser.close();}
}
for(const [w,h]of [[320,568],[375,667],[390,844],[393,852],[430,932],[320,500]])if(await access(`${dir}/mobile-before-${w}-${h}.png`).then(()=>true,()=>false))assert((await readFile(`${dir}/mobile-before-${w}-${h}.png`)).equals(await readFile(`${dir}/mobile-after-${w}-${h}.png`)));
console.log('Six mobile Hero screenshots unchanged; reduced motion and blocked-autoplay CTA passed.');
