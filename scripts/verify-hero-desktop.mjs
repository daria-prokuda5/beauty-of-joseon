import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,access} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
await mkdir('test-results/hero-desktop',{recursive:true});
for(const [name,type]of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const width of name==='chrome'?[1024,1280,1440,1536,1920]:[1024,1920]){
   if(process.env.TEST_WIDTHS&&!process.env.TEST_WIDTHS.split(',').includes(String(width)))continue;
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const hero=page.locator('.hero'),video=hero.locator('video');
   await video.evaluate(v=>{window.originalHero=v;window.heroLoads=0;const b=v.getBoundingClientRect();window.heroBounds=[b.x,b.y,b.width,b.height];v.addEventListener('loadstart',()=>window.heroLoads++);});
   if(name==='chrome'){
    await expect.poll(()=>video.evaluate(v=>v.currentTime),{timeout:10000}).toBeGreaterThan(.2);
    assert.equal(await page.locator('.hero-visual').evaluate(el=>getComputedStyle(el).clipPath),'none');
    if(width===1440)await page.screenshot({path:'test-results/hero-desktop/intro-1440.png'});
    await expect(hero).toHaveAttribute('data-hero-phase','transition',{timeout:10000});
    assert(await video.evaluate(v=>v.currentTime>=3.5&&v.currentTime<4.3));
    if(width===1440)await page.screenshot({path:'test-results/hero-desktop/reveal-1440.png'});
    await expect.poll(()=>video.evaluate(v=>v.ended),{timeout:10000}).toBe(true);
   }
   await expect(hero).toHaveAttribute('data-hero-phase','final',{timeout:10000});
   await expect(page.locator('.hero-cta')).toBeVisible();await expect(page.locator('.hero-price')).toHaveText('598 ₴');
   const composition=await hero.evaluate(el=>{const r=el.getBoundingClientRect(),v=el.querySelector('video'),b=v.getBoundingClientRect(),s=getComputedStyle(v),cta=el.querySelector('.hero-cta').getBoundingClientRect();return{hero:[r.x,r.y,r.width,r.height],video:[b.x,b.y,b.width,b.height],initial:window.heroBounds,clip:getComputedStyle(el.querySelector('.hero-visual')).clipPath,transform:s.transform,filter:s.filter,fit:s.objectFit,ctaBottom:cta.bottom,source:v.currentSrc,native:[v.videoWidth,v.videoHeight],same:v===window.originalHero,time:v.currentTime,loads:window.heroLoads,height:r.height,loop:v.loop,poster:v.poster};});
   assert(composition.same&&!composition.loop);assert.deepEqual(composition.video,composition.hero);assert.deepEqual(composition.video,composition.initial);assert.equal(composition.clip,'none');assert.equal(composition.transform,'none');assert.equal(composition.filter,'none');assert.equal(composition.fit,'cover');assert(composition.ctaBottom<=900);assert.equal(composition.height,844);
   if(name==='chrome')assert.deepEqual(composition.native,[1782,1002]);
   assert(composition.poster.endsWith('/videos/posters/hero-desktop.png'));
   const posterSize=await video.evaluate(async v=>{const i=new Image();i.src=v.poster;await i.decode();return[i.naturalWidth,i.naturalHeight];});assert.deepEqual(posterSize,[1782,1002]);
   await page.screenshot({path:`test-results/hero-desktop/${name}-${width}.png`});
   await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(150);
   await page.locator('.hero-ingredients').click();await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#ingredients');
   await page.waitForTimeout(700);await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   if(name==='chrome'){const after=await video.evaluate(v=>({time:v.currentTime,loads:window.heroLoads,same:v===window.originalHero}));assert(after.same&&after.loads===composition.loads&&Math.abs(after.time-composition.time)<.01);}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await page.close();console.log(`${name} ${width}: full bleed, unchanged native video/final frame, price, CTA and ingredients link passed`);
  }
  const records=[];
  for(const [width,height]of [[320,568],[375,667],[390,844],[393,852],[430,932],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:width<1024}),requests=[];page.on('request',r=>{if(r.url().includes('.mp4'))requests.push(r.url());});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true');
   await expect(page.locator('.hero video')).not.toHaveAttribute('src');
   if(width<1024){
    records.push(await page.evaluate(width=>({width,boxes:['.hero','.hero-copy','.hero-cta'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})}),width));
    await expect(page.locator('.desktop-hero-details')).not.toBeVisible();
   }else await expect(page.locator('.hero')).toHaveAttribute('data-hero-phase','final');
   assert.equal(await page.locator('.hero-cta').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(91, 42, 31)');
   assert.equal(await page.locator('.ingredient-fill').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(201, 115, 42)');
   assert.equal(await page.locator('.footer').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(91, 42, 31)');
   assert.equal(requests.length,0);await page.screenshot({path:`test-results/hero-desktop/${name}-reduced-${width}.png`});await page.close();
  }
  // The mobile CTA is independently placed in the new clip's negative space.
  if(await access('test-results/responsive-video-before/geometry.json').then(()=>true,()=>false))assert.deepEqual(records.map(r=>({...r,boxes:r.boxes.slice(0,2)})),JSON.parse(await readFile('test-results/responsive-video-before/geometry.json','utf8')).map(r=>({...r,boxes:r.boxes.slice(0,2)})));
  const blocked=await browser.newPage({viewport:{width:1440,height:900}});await blocked.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Autoplay blocked','NotAllowedError'));});await blocked.goto(url);await expect(blocked.locator('.hero')).toHaveAttribute('data-hero-phase','final');await blocked.locator('.hero-cta').click();await expect(blocked.locator('.flow-cart')).toBeVisible();await blocked.close();
  console.log(`${name}: mobile geometry, palette, reduced motion and autoplay fallback passed`);
 }finally{await browser.close();}
}
