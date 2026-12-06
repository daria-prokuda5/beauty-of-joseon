import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
for(const width of [320,375,393,430]){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/');
 await page.waitForFunction(()=>document.querySelector('#ingredients').classList.contains('ingredients-motion'));
 await expect(page.locator('.review .stars')).toHaveCount(4);
 await expect(page.locator('.review-prototype')).toHaveCount(0);
 await expect(page.locator('.reviews-note')).toHaveCount(0);
 await expect(page.locator('.review-disclosure')).toHaveCount(0);
 await expect(page.locator('#reviews-title')).toHaveText('Приклади вражень');
 const data=await page.locator('#ingredients').evaluate(el=>({top:el.getBoundingClientRect().top+scrollY-document.querySelector('.site-header').offsetHeight,distance:Math.max(1000,el.querySelector('.ingredients-pin').offsetHeight*2)}));
 for(const [progress,active] of [[0,0],[.5,1],[1,2],[.5,1],[0,0]]){
  await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),data.top+data.distance*progress);
  await expect(page.locator('#ingredients')).toHaveAttribute('data-active-ingredient',String(active));
  await page.waitForFunction(index=>[...document.querySelectorAll('#ingredients video')].every((v,i)=>i===index?!v.paused:v.paused),active);
  const box=await page.locator('.ingredient-circle').first().boundingBox();assert(Math.abs(box.width-Math.min(width*.88,350))<1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('#ingredients')).not.toHaveClass(/ingredients-motion/);
 assert(await page.locator('#ingredients video').evaluateAll(nodes=>nodes.every(v=>v.paused&&!v.hasAttribute('src'))));
 const boxes=await page.locator('.ingredient-panel').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));assert(boxes[0]<boxes[1]&&boxes[1]<boxes[2]);
 await page.close();console.log(`${width}px: forward/reverse, active-only playback, circle, stars, overflow and reduced motion passed`);
}
}finally{await browser.close();}
