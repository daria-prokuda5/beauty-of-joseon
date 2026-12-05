import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
await mkdir('test-results/ui',{recursive:true});
try {
for(const [width,height] of [[320,852],[375,852],[393,852],[430,852],[768,852],[1024,852],[1440,852],[393,568],[844,390]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    localStorage.setItem('boj-cart-v1',JSON.stringify({count:1,selected:1}));
    sessionStorage.setItem('boj-checkout-v1',JSON.stringify({fullName:'Олена Коваль',phone:'+380501234567',email:'demo@example.com',consent:true,delivery:'branch',city:'Київ',carrier:'Нова пошта',branch:'Відділення №12',address:'',payment:'receipt'}));
  });
  await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/beauty-of-joseon/',{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await page.locator('.purchase-cta').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(46, 74, 64)');
  assert(await page.locator('video').evaluateAll(videos=>videos.every(v=>getComputedStyle(v).filter==='none')));
  if(width===393 && height===852)await page.screenshot({path:'test-results/ui/home-393.png',fullPage:true});
  for(const panel of ['menu','cart','contacts','delivery','payment','review','complete']){
    await page.evaluate(value=>location.hash=value,panel);
    await expect(page.locator(`.flow-${panel}`)).toBeVisible();
    const size=await page.locator('.flow-screen').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.getBoundingClientRect().height}));
    assert(size.scroll<=size.width,`Overflow: ${panel} at ${width}`);
    await page.locator('dialog').evaluate(el=>el.scrollTop=el.scrollHeight);
    for(const selector of ['.flow-header','.flow-header .icon-button:first-child','.close-flow']){
      const box=await page.locator(selector).boundingBox();
      assert(box && box.y>=0 && box.y+box.height<=height && box.x>=0 && box.x+box.width<=width,`Clipped header: ${panel} at ${width}x${height}`);
    }
    const cta=page.locator(`.flow-${panel} .flow-primary`).first();
    await cta.scrollIntoViewIfNeeded();
    assert.equal(await cta.evaluate(el=>el.getBoundingClientRect().height),54);
    if(panel==='cart'){
      const gap=await page.evaluate(()=>document.querySelector('.cart-product').getBoundingClientRect().top-document.querySelector('.flow-cart h2').getBoundingClientRect().bottom);
      assert(gap<=25);
    }
    if(panel==='delivery')assert.equal(await page.locator('.choice.selected').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(221, 230, 223)');
    if(width===393 && height===852){await page.locator('dialog').evaluate(el=>el.scrollTop=0);await page.locator('dialog').screenshot({path:`test-results/ui/${panel}-393.png`});}
    results.push({width,height,panel,...size});
  }
  await page.close();
}
await writeFile('test-results/ui/results.json',JSON.stringify(results,null,2));
console.log(`${results.length} UI layouts passed: palette, compact spacing, sticky headers, short viewports and unchanged media.`);
} finally {await browser.close();}
