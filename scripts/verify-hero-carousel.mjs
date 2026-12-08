import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,access} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/',dir='test-results/hero-carousel',baseline='test-results/hero-refinement';
await mkdir(dir,{recursive:true});
for(const [name,type]of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const width of [1024,1280,1440,1920]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),mp4=[],errors=[];page.on('request',r=>{if(r.url().includes('.mp4'))mp4.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});const carousel=page.locator('.hero-photo-carousel'),images=carousel.locator('img');await expect(carousel).toHaveAttribute('data-ready','true');await page.evaluate(()=>document.fonts.ready);
   assert.deepEqual(await images.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src'))),['firstphoto.png','secondphoto.png','thirdphoto.png'].map(f=>`/beauty-of-joseon/images/${f}`));
   await expect(page.locator('.hero video')).not.toHaveAttribute('src');assert.equal(mp4.length,0);await expect(carousel.locator('.hero-photo-play')).toHaveCount(0);await expect(carousel.locator('[aria-current="true"]')).toHaveAttribute('aria-disabled','true');await expect(carousel).toHaveAttribute('data-running','false');
   const left=await page.locator('.hero-editorial').boundingBox(),right=await carousel.boundingBox();assert.equal(left.width,width/2);assert.equal(right.width,width/2);assert.equal(left.height,right.height);assert.equal(left.x+left.width,right.x);
   if(name==='chrome'&&[1440,1920].includes(width)&&await access(`${baseline}/before-${width}-900.png`).then(()=>true,()=>false))assert((await page.locator('.hero-editorial').screenshot()).equals(await readFile(`${baseline}/before-${width}-900.png`)),'Left panel changed');
   for(const index of [0,1,2]){
    if(index!==Number(await carousel.getAttribute('data-slide')))await carousel.locator('.hero-photo-progress button').nth(index).click();await expect(carousel).toHaveAttribute('data-slide',String(index));
    const media=await images.nth(index).evaluate(img=>{const b=img.getBoundingClientRect(),s=getComputedStyle(img);return{w:b.width,h:b.height,nw:img.naturalWidth,nh:img.naturalHeight,fit:s.objectFit,transform:s.transform,transition:s.transitionDuration};});assert.equal(media.w,right.width);assert.equal(media.h,right.height);assert.equal(media.fit,'cover');assert.equal(media.transform,'none');assert.equal(media.transition,'0s');assert(media.nw>=media.w&&media.nh>=media.h);
    await page.evaluate(()=>document.activeElement?.blur());await page.screenshot({path:`${dir}/${name}-${width}-slide-${index+1}.png`});
   }
   await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();assert.deepEqual(errors,[]);await page.close();console.log(`${name} ${width}: equal panels, three original photos, manual controls, reduced motion, purchase and zero MP4 requests passed`);
  }
  const page=await browser.newPage({viewport:{width:1440,height:900}}),mp4=[];page.on('request',r=>{if(r.url().includes('.mp4'))mp4.push(r.url());});await page.goto(url,{waitUntil:'domcontentloaded'});
  const carousel=page.locator('.hero-photo-carousel'),dots=carousel.locator('.hero-photo-progress button'),active=carousel.locator('.hero-photo-progress [aria-current="true"]');await expect(carousel).toHaveAttribute('data-ready','true');await expect(carousel).toHaveAttribute('data-running','true');
  const entrance=await page.locator('.hero-editorial').evaluate(root=>{window.heroHeading=root.querySelector('h1');window.heroEntrance=window.heroHeading.getAnimations()[0];return ['h1','.hero-description','.product-identity','.hero-price','.hero-actions'].map(selector=>{const el=root.querySelector(selector),s=getComputedStyle(el),a=el.getAnimations()[0];return{duration:s.animationDuration,delay:parseFloat(s.animationDelay),easing:s.animationTimingFunction,iterations:a.effect.getTiming().iterations,first:a.effect.getKeyframes()[0]};});});
  assert.deepEqual(entrance.map(a=>a.delay),[0,.1,.2,.3,.4]);for(const a of entrance){assert.equal(a.duration,'1.1s');assert.equal(a.easing,'cubic-bezier(0.22, 1, 0.36, 1)');assert.equal(a.iterations,1);assert.equal(a.first.opacity,'0');assert(a.first.transform.includes('16'));}
  const progress=()=>dots.evaluateAll(nodes=>nodes.map(n=>n.querySelector('span').getAnimations()[0]?.currentTime||0));
  await page.waitForTimeout(200);await carousel.hover();await expect(carousel).toHaveAttribute('data-running','false');await page.waitForTimeout(40);const paused=await progress();await page.waitForTimeout(200);assert.deepEqual(await progress(),paused);
  await page.mouse.move(0,0);await carousel.focus();await expect(carousel).toHaveAttribute('data-running','false');
  for(const [key,index]of [['ArrowRight',1],['End',2],['Home',0],['ArrowLeft',2]]){await page.keyboard.press(key);await expect(carousel).toHaveAttribute('data-slide',String(index));}
  await page.locator('.hero-cta').focus();await expect(carousel).toHaveAttribute('data-running','true');assert.equal(await active.locator('span').evaluate(el=>el.getAnimations()[0].effect.getTiming().duration),3500);const start=Date.now();await page.waitForTimeout(2200);await expect(carousel).toHaveAttribute('data-slide','2');await expect(carousel).toHaveAttribute('data-slide','0',{timeout:2200});assert(Date.now()-start>=3200,'Manual navigation did not reset the 3500ms duration');
  await page.waitForTimeout(950);assert.equal(await carousel.locator('img[data-active="true"]').evaluate(el=>getComputedStyle(el).opacity),'1');assert.equal(await carousel.locator('img[data-active="true"]').evaluate(el=>getComputedStyle(el).transitionDuration),'0.9s');assert.equal(await carousel.locator('img:not([data-active="true"])').evaluateAll(nodes=>nodes.filter(n=>+getComputedStyle(n).opacity>0).length),0);
  await expect(carousel).toHaveAttribute('data-slide','1',{timeout:4000});await expect(carousel).toHaveAttribute('data-slide','2',{timeout:4000});
  assert(await page.locator('.hero h1').evaluate(el=>el===window.heroHeading&&el.getAnimations()[0]===window.heroEntrance&&window.heroEntrance.playState==='finished'),'Text entrance replayed');
  await active.click();await expect(active).toHaveAttribute('aria-pressed','true');await expect(active).toHaveAttribute('aria-label',/Відновити/);await page.mouse.move(0,0);await page.locator('.hero-cta').focus();await expect(carousel).toHaveAttribute('data-running','false');const held=await carousel.getAttribute('data-slide');await page.waitForTimeout(3700);await expect(carousel).toHaveAttribute('data-slide',held);
  await active.focus();await page.keyboard.press('Enter');await expect(active).toHaveAttribute('aria-pressed','false');await expect(active).toHaveAttribute('aria-label',/Призупинити/);await page.mouse.move(0,0);await page.locator('.hero-cta').focus();await expect(carousel).toHaveAttribute('data-running','true');await expect(page.locator('.hero video')).not.toHaveAttribute('src');assert(!mp4.some(u=>/videos\/(?:Adobe Express 2026-12-07 00\.(?:20\.10|57\.43)\.mp4|hero\.mp4)/.test(decodeURI(u))));await page.close();console.log(`${name}: 1100ms one-time stagger, 3500/900ms cycle, indicator pause/resume, hover/focus, keyboard and timer reset passed`);
  for(const [width,height]of [[320,568],[375,667],[390,844],[393,852],[430,932],[320,500]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,reducedMotion:'reduce'}),photos=[];p.on('request',r=>{if(/(?:first|second|third)photo\.png/.test(r.url()))photos.push(r.url());});await p.goto(url,{waitUntil:'domcontentloaded'});await expect(p.locator('.hero video')).toHaveAttribute('data-video-variant','mobile');await expect(p.locator('.hero')).toHaveAttribute('data-hero-visible','true');await p.evaluate(()=>document.fonts.ready);await expect(p.locator('.hero-photo-carousel')).toHaveCount(0);assert.equal(photos.length,0);
   if(name==='chrome'&&await access(`${baseline}/before-${width}-${height}.png`).then(()=>true,()=>false))assert((await p.locator('.hero').screenshot()).equals(await readFile(`${baseline}/before-${width}-${height}.png`)),`Mobile ${width} changed`);await p.close();
  }
  console.log(`${name}: mobile screenshots preserved, no desktop image downloads on mobile`);
 }finally{await browser.close();}
}
