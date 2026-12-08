import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,access} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
const desktop='Adobe Express 2026-12-07 00.57.43.mp4',mobile='Adobe Express 2026-12-07 00.20.10.mp4',texture='Adobe Express 2026-12-07 00.28.27.mp4';
await mkdir('test-results/responsive-videos',{recursive:true});
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const [width,height] of name==='chrome'?[[1024,900],[1280,900],[1440,900],[1920,900],[320,568],[375,667],[390,844],[393,852],[430,932]]:[[1024,900],[1920,900],[390,844]]){
   if(width>=1024)continue; // Desktop photography is covered by verify-hero-carousel.mjs.
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<1024,isMobile:width<1024}),requests=[],errors=[];
   page.on('request',r=>{if(r.url().includes('.mp4'))requests.push(decodeURI(r.url()));});page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});const hero=page.locator('.hero'),video=hero.locator('video'),isDesktop=width>=1024;
   await expect(video).toHaveAttribute('data-video-variant',isDesktop?'desktop':'mobile');
   await expect(video).toHaveAttribute('src',`/beauty-of-joseon/videos/${isDesktop?desktop:mobile}`);
   await expect(hero).toHaveAttribute('data-hero-visible','true',{timeout:10000});
   if(name==='chrome')await expect.poll(()=>video.evaluate(v=>v.ended),{timeout:10000}).toBe(true);
   const b=await hero.boundingBox(),v=await video.boundingBox(),cta=await page.locator('.hero-cta').boundingBox();
   assert(Math.abs(b.x)<1&&Math.abs(b.width-width)<1);
   if(isDesktop)assert(Math.abs(v.width-width/2)<1);
   else assert(Math.abs(v.width-b.width)<1&&Math.abs(v.height-b.height)<1);
   assert(cta.y>=0&&cta.y+cta.height<=height+1);assert(await video.evaluate(v=>!v.loop&&v.muted&&v.playsInline&&getComputedStyle(v).objectFit==='cover'));
   await page.screenshot({path:`test-results/responsive-videos/${name}-hero-${width}.png`});
   await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();
   const end=await video.evaluate(v=>v.currentTime);
   await page.locator('.texture').scrollIntoViewIfNeeded();const tv=page.locator('.texture video');
   await expect(tv).toHaveAttribute('src',`/beauty-of-joseon/videos/${isDesktop?texture:'texture.mp4'}`);
   if(isDesktop){
    await expect(page.locator('.desktop-texture-subtitle')).toBeVisible();
    const bounds=await page.locator('.texture').evaluate(el=>{const r=el.getBoundingClientRect(),v=el.querySelector('video').getBoundingClientRect(),t=el.querySelector('.texture-copy').getBoundingClientRect();return{w:r.width,vw:v.width,x:v.x,tx:t.right,mask:getComputedStyle(el.querySelector('video')).maskImage};});
    assert.equal(bounds.w,width);assert.equal(bounds.vw,width);assert.equal(bounds.x,0);assert.equal(bounds.mask,'none');assert(bounds.tx<width*.48);
    await page.locator('.texture').screenshot({path:`test-results/responsive-videos/${name}-texture-${width}.png`,style:'.site-header{visibility:hidden}'});
   }
   await page.locator('.texture-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.keyboard.press('Escape');
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   if(name==='chrome')assert(Math.abs(await video.evaluate(v=>v.currentTime)-end)<.02);
   assert(!requests.some(u=>u.endsWith(isDesktop?mobile:desktop)));assert(!requests.some(u=>u.endsWith(isDesktop?'/texture.mp4':texture)));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   await page.close();console.log(`${name} ${width}x${height}: video selection, full bleed, CTA, end frame and overflow passed`);
  }
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),requests=[];
   page.on('request',r=>{if(r.url().includes('.mp4'))requests.push(r.url());});await page.goto(url);
   await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true');await expect(page.locator('.hero video')).not.toHaveAttribute('src');
   if(width<1024)await expect(page.locator('.hero video')).toHaveAttribute('poster',/hero-mobile\.webp$/);
   else await expect(page.locator('.hero-photo-carousel')).toBeVisible();
   await page.locator('.texture').scrollIntoViewIfNeeded();await expect(page.locator('.texture video')).not.toHaveAttribute('src');assert.equal(requests.length,0);await page.close();
  }
  const blocked=await browser.newPage({viewport:{width:390,height:844}});
  await blocked.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Autoplay blocked','NotAllowedError'));});
  await blocked.goto(url);await expect(blocked.locator('.hero')).toHaveAttribute('data-hero-visible','true');await blocked.locator('.hero-cta').click();await expect(blocked.locator('.flow-cart')).toBeVisible();await blocked.close();
  console.log(`${name}: reduced-motion and blocked-autoplay fallbacks passed`);
 }finally{await browser.close();}
}
// Mobile geometry is preserved; UI colors intentionally follow the new palette.
if(await access('test-results/responsive-video-before/geometry.json').then(()=>true,()=>false)){
 const geometry=async label=>JSON.parse(await readFile(`test-results/responsive-video-${label}/geometry.json`,'utf8')).map(r=>({...r,boxes:r.boxes.slice(0,2)}));
 assert.deepEqual(await geometry('before'),await geometry('after'));
 console.log('Mobile Hero and text geometry unchanged; CTA is verified separately.');
}
