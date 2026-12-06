import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
await mkdir('test-results/hero-header',{recursive:true});
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const [width,height] of process.env.TEST_INTERACTIONS_ONLY?[]:[[320,568],[375,667],[390,844],[393,852],[430,932],[390,650],[390,568],[320,500]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
   const geometry=await page.evaluate(()=>{
    const hero=document.querySelector('.hero'),video=hero.querySelector('video'),cta=hero.querySelector('.hero-cta');
    const h=hero.getBoundingClientRect(),v=video.getBoundingClientRect(),c=cta.getBoundingClientRect();
    return {hero:[h.x,h.y,h.width,h.height],video:[v.x,v.y,v.width,v.height],cta:[c.y,c.bottom],fit:getComputedStyle(video).objectFit,position:getComputedStyle(video).position,header:document.querySelector('.site-header').getBoundingClientRect().bottom,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.deepEqual(geometry.video,geometry.hero);
   assert.equal(geometry.fit,'cover');assert.equal(geometry.position,'absolute');
   assert(geometry.cta[0]>geometry.header&&geometry.cta[1]<=height);
   assert(!geometry.overflow);
   if(name==='chrome'&&[390,393].includes(width))await page.screenshot({path:`test-results/hero-header/${width}-${height}.png`});
   await page.close();console.log(`${name} ${width}x${height}: full-bleed bounds, cover, CTA and overflow passed`);
  }
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
  await expect(page.locator('#routine')).toHaveAttribute('data-motion','ready');
  const header=page.locator('.site-header');
  await expect(header).toHaveAttribute('data-hidden','false');
  const scroll=async y=>{await page.evaluate(top=>scrollTo({top,behavior:'instant'}),y);await page.waitForTimeout(70);};
  await scroll(300);await expect(header).toHaveAttribute('data-hidden','true');
  await page.waitForTimeout(300);assert((await header.boundingBox()).y< -50);
  await scroll(295);await expect(header).toHaveAttribute('data-hidden','true');
  await scroll(283);await expect(header).toHaveAttribute('data-hidden','false');
  await page.waitForTimeout(320);assert(Math.abs((await header.boundingBox()).y)<1);
  await page.waitForTimeout(200);await expect(header).toHaveAttribute('data-hidden','false');
  await page.locator('.menu-trigger').click();
  await expect(page.locator('.flow-menu')).toBeVisible();await scroll(500);
  await expect(header).toHaveAttribute('data-hidden','false');
  await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(200);
  await page.locator('.cart-trigger').click();await expect(page.locator('.flow-cart')).toBeVisible();
  await scroll(650);await expect(header).toHaveAttribute('data-hidden','false');
  await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(200);
  await page.evaluate(()=>document.activeElement?.blur());
  await scroll(800);await expect(header).toHaveAttribute('data-hidden','true');
  await scroll(0);await expect(header).toHaveAttribute('data-hidden','false');
  await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true',{timeout:8000});
  const hero=page.locator('.hero-media');assert.equal(await hero.getAttribute('loop'),null);
  await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('1');
  await page.keyboard.press('Escape');
  const decoded=await hero.evaluate(v=>!v.error);
  if(decoded){await page.waitForFunction(()=>{const v=document.querySelector('.hero-media');return v.ended&&v.paused;},null,{timeout:20000});const time=await hero.evaluate(v=>v.currentTime);await scroll(500);await scroll(0);assert.equal(await hero.evaluate(v=>v.currentTime),time);}
  await page.locator('#reviews').scrollIntoViewIfNeeded();
  await expect(page.locator('.reviews-note')).toHaveCount(0);
  await expect(page.locator('.review-disclosure p')).not.toBeVisible();
  await page.locator('.review-disclosure summary').click();
  await expect(page.locator('.review-disclosure p')).toContainText('вигадані приклади');
  await expect(page.locator('.review-disclosure p')).toBeVisible();
  await expect(page.locator('.review .stars')).toHaveCount(4);
  await page.locator('.review-track').focus();await page.keyboard.press('End');
  await expect(page.locator('.review').last()).toHaveAttribute('data-active','true');
  assert.deepEqual(errors,[]);await page.close();
  console.log(`${name}: direction threshold, stop, top reset, dialog lock, Hero playback/CTA, review disclosure and slider passed${decoded?'':' (MP4 decoder unavailable)'}`);
 }finally{await browser.close();}
}
