import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const width of name==='chrome'?[1024,1280,1440,1536,1920]:[1024,1920]){
   if(process.env.TEST_WIDTHS&&!process.env.TEST_WIDTHS.split(',').includes(String(width)))continue;
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
   await expect(page.locator('#ingredients')).toHaveClass(/ingredients-motion/);
   await expect(page.locator('#routine')).toHaveAttribute('data-motion','ready');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const full=await page.locator('main>section:not(.hero),main>.footer').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return{x:r.x,right:r.right};}));
   assert(full.every(r=>Math.abs(r.x)<1&&Math.abs(r.right-width)<1));
   const story=await page.locator('#story').evaluate(el=>({media:el.querySelector('.history-art').getBoundingClientRect().left,text:el.querySelector('h2').getBoundingClientRect().right,mask:getComputedStyle(el.querySelector('.history-art')).maskImage}));
   assert(story.media>story.text&&story.mask!=='none');
   await expect(page.locator('.desktop-texture-subtitle')).toBeVisible();
   const texture=await page.locator('.texture').evaluate(el=>({text:el.querySelector('.texture-copy').getBoundingClientRect().right,video:el.querySelector('video').getBoundingClientRect().left,copyX:el.querySelector('.texture-copy').getBoundingClientRect().left,ctaX:el.querySelector('.cta').getBoundingClientRect().left}));
   assert(Math.abs(texture.video)<1&&texture.text<width*.48&&Math.abs(texture.copyX-texture.ctaX)<1);
   const ingredient=page.locator('#ingredients');
   const bounds=await ingredient.evaluate(el=>({start:el.getBoundingClientRect().top+scrollY-document.querySelector('.site-header').offsetHeight,distance:Math.max(720,el.querySelector('.ingredients-pin').offsetHeight*1.25)}));
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start+20);
   const circle=await page.locator('.ingredient-circle').first().boundingBox(),copy=await page.locator('.ingredient-copy').first().boundingBox();assert(circle.width>350&&circle.x+circle.width<copy.x);
   for(const index of [2,0,1]){
    await page.locator('.ingredient-progress button').nth(index).click();
    await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-(bounds.start+bounds.distance*[.12,.52,.9][index]))).toBeLessThan(2);
    await expect(ingredient).toHaveAttribute('data-active-ingredient',String(index));
   }
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start+bounds.distance*.12);await expect(ingredient).toHaveAttribute('data-active-ingredient','0');
   const routine=page.locator('#routine');
   const range=await routine.evaluate(el=>{const r=el.getBoundingClientRect();return{start:r.top+scrollY-innerHeight*.85,end:r.bottom+scrollY-innerHeight*.75,height:r.height};});assert(range.height<700);
   const images=await routine.locator('.routine-illustration').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y};}));
   assert(images[0].x<images[1].x&&images[1].x<images[2].x&&images.every(r=>Math.abs(r.y-images[0].y)<1));
   await expect(routine.locator('.routine-line-desktop')).toHaveCount(2);
   for(const progress of [0,.5,1,.5,0,1]){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),range.start+(range.end-range.start)*progress);await page.waitForTimeout(100);
    const opacity=await routine.locator('.routine-illustration').evaluateAll(nodes=>nodes.map(n=>+getComputedStyle(n).opacity));
    if(progress===0)assert(opacity.every(v=>v<.05));if(progress===1)assert(opacity.every(v=>v>.99));if(progress===.5)assert(opacity[0]>.99&&opacity[1]>.1&&opacity[2]<.05);
   }
   await page.locator('#reviews').scrollIntoViewIfNeeded();
   const track=page.locator('.review-track'),cards=page.locator('.review'),dots=page.locator('.review-pagination button');
   assert.equal(await cards.evaluateAll(nodes=>{const b=nodes[0].parentElement.getBoundingClientRect();return nodes.filter(n=>{const r=n.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;}).length;}),3);
   const heights=await cards.evaluateAll(nodes=>nodes.map(n=>n.offsetHeight));assert(heights.every(h=>h===heights[0]));assert(await cards.evaluateAll(nodes=>nodes.every(n=>n.scrollHeight<=n.clientHeight)));
   for(const index of [3,0,2]){await dots.nth(index).click();await expect(cards.nth(index)).toHaveAttribute('data-active','true');await page.waitForTimeout(450);assert(await cards.nth(index).evaluate(n=>{const r=n.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;}));}
   await page.getByRole('button',{name:'Попереднє враження',exact:true}).click();await expect(cards.nth(1)).toHaveAttribute('data-active','true');
   await page.getByRole('button',{name:'Наступне враження',exact:true}).click();await expect(cards.nth(2)).toHaveAttribute('data-active','true');
   await track.focus();await page.keyboard.press('End');await expect(cards.last()).toHaveAttribute('data-active','true');
   const faq=page.locator('.faq-item').first();await faq.locator('summary').click();await expect(faq.locator('summary')).toHaveAttribute('aria-expanded','true');await page.waitForTimeout(330);assert((await faq.locator('.faq-answer').boundingBox()).height>20);await faq.locator('summary').click();
   const purchase=await page.locator('#purchase').evaluate(el=>({art:el.querySelector('.purchase-art').getBoundingClientRect().right,heading:el.querySelector('h2').getBoundingClientRect().left,cta:el.querySelector('.purchase-cta').getBoundingClientRect().left}));assert(purchase.art<purchase.heading&&Math.abs(purchase.heading-purchase.cta)<1);
   await page.locator('.purchase-controls button').last().click({clickCount:2});await expect(page.locator('.purchase-controls output')).toHaveText('3');await page.locator('.purchase-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('3');await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);
   await page.locator('.texture-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('3');await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);
   const footer=await page.locator('.footer').evaluate(el=>({brand:el.querySelector('.footer-brand').getBoundingClientRect().right,links:el.querySelector('.footer-links').getBoundingClientRect().left}));assert(footer.links>footer.brand);
   await page.locator('.footer-links button').first().click();await expect(page.locator('.info-content h2')).toHaveText('Доставка');await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();
   await page.emulateMedia({reducedMotion:'reduce'});await expect(ingredient).not.toHaveClass(/ingredients-motion/);assert(await routine.locator('.routine-illustration').evaluateAll(nodes=>nodes.every(n=>+getComputedStyle(n).opacity===1)));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   await page.close();console.log(`${name} ${width}px: full bleed, columns, masks, ingredient/reveal/review navigation, FAQ, cart, footer and reduced motion passed`);
  }
 }finally{await browser.close();}
}
