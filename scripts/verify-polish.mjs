import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
await mkdir('test-results/polish',{recursive:true});
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const [width,height] of [[320,568],[375,667],[390,844],[393,852],[430,932]]){
   if(process.env.TEST_WIDTHS&&!process.env.TEST_WIDTHS.split(',').includes(String(width)))continue;
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET')writes.push(r.url());});
   await page.addInitScript(()=>{window.cartPulses=[];const original=Element.prototype.animate;Element.prototype.animate=function(frames,options){if(this.closest('.cart-trigger'))window.cartPulses.push(options.duration);return original.call(this,frames,options);};});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
   await expect(page.locator('#ingredients')).toHaveClass(/ingredients-motion/);
   await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
   const bounds=await page.locator('#ingredients').evaluate(el=>({start:el.getBoundingClientRect().top+scrollY-document.querySelector('.site-header').offsetHeight,distance:Math.max(1000,el.querySelector('.ingredients-pin').offsetHeight*2)}));
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start+20);
   const ingredient=page.locator('.ingredient-progress button');
   await expect(ingredient).toHaveCount(3);
   for(const [index,progress] of [[2,.9],[0,.12],[1,.52]]){
    await ingredient.nth(index).click();
    await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-(bounds.start+bounds.distance*progress))).toBeLessThan(2);
    await expect(ingredient.nth(index)).toHaveAttribute('aria-current','step');
    await expect(page.locator('#ingredients')).toHaveAttribute('data-active-ingredient',String(index));
   }
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start+bounds.distance*.12);
   await expect(ingredient.first()).toHaveAttribute('aria-current','step');
   await ingredient.last().click();await page.waitForTimeout(80);
   await page.evaluate(()=>window.dispatchEvent(new Event('touchstart')));
   // Allow the compositor's already queued scroll frame to settle.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const stopped=await page.evaluate(()=>scrollY);await page.waitForTimeout(250);
   const afterStop=await page.evaluate(()=>scrollY);
   assert(Math.abs(afterStop-stopped)<2,`Manual scroll input did not cancel navigation: ${stopped} -> ${afterStop}; target ${bounds.start+bounds.distance*.9}`);
   await ingredient.first().click();await ingredient.last().click();
   await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-(bounds.start+bounds.distance*.9))).toBeLessThan(2);
   await expect(ingredient.last()).toHaveAttribute('aria-current','step');
   assert(await ingredient.evaluateAll(nodes=>nodes.every(n=>{const r=n.getBoundingClientRect();return r.width>=44&&r.height>=44;})));
   await page.locator('#reviews').scrollIntoViewIfNeeded();
   const dots=page.locator('.review-pagination button'),cards=page.locator('.review');
   await expect(dots).toHaveCount(4);
   for(const index of [3,1,0]){await dots.nth(index).click();await expect(cards.nth(index)).toHaveAttribute('data-active','true');await expect(dots.nth(index)).toHaveAttribute('aria-current','true');}
   await page.locator('.review-track').focus();await page.keyboard.press('End');await expect(dots.last()).toHaveAttribute('aria-current','true');
   const heights=await cards.evaluateAll(nodes=>nodes.map(n=>n.offsetHeight));assert(heights.every(h=>h===heights[0]));
   assert(await dots.evaluateAll(nodes=>nodes.every(n=>n.offsetWidth>=44&&n.offsetHeight>=44)));
   const summary=page.locator('.faq-item').first().locator('summary');await summary.click();await expect(summary).toHaveAttribute('aria-expanded','true');await page.waitForTimeout(300);
   assert.equal(await summary.locator('.icon-vertical').evaluate(el=>+getComputedStyle(el).opacity),0);
   await summary.click();await expect(summary).toHaveAttribute('aria-expanded','false');
   await page.locator('.footer').scrollIntoViewIfNeeded();
   const footer=page.locator('.footer-links button');
   const positions=await footer.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
   assert.equal(positions[0].y,positions[1].y);assert.equal(positions[2].y,positions[3].y);assert(positions[2].y>positions[0].y);assert(positions.every(r=>r.w>=44&&r.h>=44));
   for(const index of [0,1,2,3]){const label=await footer.nth(index).innerText();await footer.nth(index).click();await expect(page.locator('.info-content h2')).toHaveText(label);await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);}
   await page.locator('.texture-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('1');await expect(page.locator('.flow-cart>.flow-kicker')).toHaveCount(0);
   await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);
   await page.locator('.purchase-controls .quantity button').last().click({clickCount:2});await expect(page.locator('.purchase-controls output')).toHaveText('3');
   await page.locator('.texture-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('1');
   await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);await expect(page.locator('.purchase-controls output')).toHaveText('3');
   await page.locator('.purchase-cta').click();await expect(page.locator('.flow-cart .quantity output')).toHaveText('4');
   assert.deepEqual(await page.evaluate(()=>window.cartPulses),[250,250]);
   if(width===393){
    await page.getByRole('button',{name:'Оформити замовлення',exact:true}).click();
    assert.equal(await page.locator('.flow-contacts').evaluate(el=>getComputedStyle(el).animationDuration),'0.225s');
    await page.getByRole('button',{name:'Далі · до доставки',exact:true}).click();await expect(page.locator('.field-error')).toHaveCount(4);
    await page.locator('[name=fullName]').fill('Олена Коваль');await page.locator('[name=phone]').fill('+380501234567');await page.locator('[name=email]').fill('test@example.com');await page.locator('[name=consent]').check();
    await page.getByRole('button',{name:'Далі · до доставки',exact:true}).click();await page.locator('[name=city]').fill('Київ');await page.locator('[name=branch]').fill('Відділення №12');
    await page.getByRole('button',{name:'Далі · до оплати',exact:true}).click();await page.locator('[name=payment][value=card]').check();
    await expect(page.locator('.flow-payment')).toContainText('оплата не виконується');await page.getByRole('button',{name:'Перевірити замовлення',exact:true}).click();
    await expect(page.locator('.flow-review')).toContainText('Замовлення не надсилається');await page.reload({waitUntil:'domcontentloaded'});await expect(page.locator('.flow-review')).toContainText('Відділення №12');
    await page.getByRole('button',{name:'Редагувати: ДОСТАВКА',exact:true}).click();await page.locator('[name=branch]').fill('Відділення №8');await page.getByRole('button',{name:'Повернутися до перевірки',exact:true}).click();await expect(page.locator('.flow-review')).toContainText('Відділення №8');
    await page.getByRole('button',{name:'Підтвердити замовлення',exact:true}).click();await expect(page.locator('.demo-complete')).toContainText('Замовлення не надіслано магазину. Оплату не виконано.');
   }
   await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();await page.waitForTimeout(100);
   await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.waitForTimeout(320);
   await page.locator('.menu-trigger').click();await expect(page.locator('.flow-menu h2')).toHaveText('Меню');await expect(page.locator('.flow-menu>.flow-kicker')).toHaveCount(0);await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();
   await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('#ingredients')).not.toHaveClass(/ingredients-motion/);await ingredient.nth(1).click();await expect(ingredient.nth(1)).toHaveAttribute('aria-current','step');
   assert.equal(await page.locator('.purchase-controls output span').evaluate(el=>getComputedStyle(el).animationName),'none');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   await page.close();console.log(`${name} ${width}px: ingredients, interruption/reverse, pagination, cards, FAQ, footer, cart/quantity, reduced motion${width===393?', full checkout/edit/reload':''} passed`);
  }
 }finally{await browser.close();}
}
