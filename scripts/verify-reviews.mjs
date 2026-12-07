import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';

const url=process.env.TEST_URL||'http://127.0.0.1:4176/beauty-of-joseon/';
const browser=await chromium.launch({channel:'chrome',headless:true});
await mkdir('test-results/reviews',{recursive:true});
const reports=[];
const palette={'bg':'#FBF3EA','surface':'#FFFDF9','section':'#F6DCCB','surface-soft':'#F2BBA5','highlight':'#C9732A','border':'#E3D0C2','text':'#2B1D18','text-muted':'#7A6558','primary':'#5B2A1F','primary-hover':'#7A3A2A','on-primary':'#FBF3EA','accent':'#C8372D','backdrop':'#2B1D1859'};
const rgb=hex=>hex.match(/[a-f\d]{2}/gi).slice(0,3).map(x=>parseInt(x,16));
const blend=(front,back,alpha)=>front.map((c,i)=>c*alpha+back[i]*(1-alpha));
const luminance=color=>color.map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const l=[luminance(a),luminance(b)].sort((a,b)=>b-a);return(l[0]+.05)/(l[1]+.05);};
const bg=rgb(palette.bg),surface=rgb(palette.surface),text=rgb(palette.text),primary=rgb(palette.primary);
for(const [foreground,background] of [[text,bg],[rgb(palette['text-muted']),bg],[surface,primary],[blend(text,bg,.75),blend(surface,bg,.75)],[blend(surface,bg,.75),blend(primary,bg,.75)]])assert(contrast(foreground,background)>=4.5,'Text contrast below 4.5');
for(const icon of ['02c85','8ebff','87c09','401b2','6f960','64e0b','4e161']){
  const svg=await readFile(`public/figma/${icon}.svg`,'utf8');
  assert(svg.includes('#5B2A1F')&&!/#(?:2E4A40|223930)/i.test(svg));
}
try{
// The desktop three-card layout is covered by verify-desktop.mjs.
for(const width of [320,375,393,430,768]){
  const context=await browser.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const page=await context.newPage();
  await page.goto(url);await page.evaluate(()=>document.fonts.ready);
  const actual=await page.evaluate(keys=>Object.fromEntries(keys.map(key=>[key,getComputedStyle(document.documentElement).getPropertyValue(`--color-${key}`).trim().toUpperCase()])),Object.keys(palette));
  assert.deepEqual(actual,palette);
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.querySelector('#reviews').scrollIntoView();});
  const track=page.locator('.review-track'),cards=page.locator('.review');
  await expect(cards).toHaveCount(4);await expect(page.locator('.swipe-hint')).toHaveCount(0);
  await expect(cards.locator('h3')).toHaveText(['Марія','Олена','Анна','Софія']);
  await expect(cards.nth(2).locator('p')).toHaveText('Дуже легка текстура, швидко вбирається. Використовую після вмивання перед кремом. Подобається, що немає липкості.');
  await expect(cards.nth(3).locator('p')).toHaveText('Сподобалося, як есенція відчувається на шкірі. Вона водяниста, тому її зручно наносити навіть у кілька шарів.');
  await expect(page.locator('.review-prototype')).toHaveCount(0);
  await expect(page.locator('.reviews-note')).toHaveCount(0);
  await expect(page.locator('.review-disclosure')).toHaveCount(0);
  await expect(page.locator('#reviews-title')).toHaveText('Приклади вражень');
  await expect(track).toHaveAttribute('aria-label','Приклади вражень');
  assert.equal(await cards.nth(2).locator('img.stars').count(),1);
  assert.equal(await cards.nth(3).locator('img.stars').count(),1);
  await expect(cards.first()).toHaveAttribute('data-active','true');
  await page.waitForTimeout(400);
  const positions=await cards.evaluateAll(nodes=>nodes.map(el=>({x:el.getBoundingClientRect().x,right:el.getBoundingClientRect().right,opacity:getComputedStyle(el).opacity,scale:getComputedStyle(el).transform,width:el.offsetWidth,height:el.offsetHeight})));
  assert.equal(positions[0].opacity,'1');assert.equal(positions[1].opacity,'0.75');
  const trackBox=await track.boundingBox();
  assert(positions[1].x<trackBox.x+trackBox.width&&positions[1].right>trackBox.x+trackBox.width,'Adjacent card must peek');
  assert(positions[0].x>=trackBox.x&&positions[0].right<=trackBox.x+trackBox.width);
  await track.focus();
  const centered=[];
  for(let index=1;index<4;index++){
    await page.keyboard.press('ArrowRight');
    await expect(cards.nth(index)).toHaveAttribute('data-active','true');
    await page.waitForTimeout(750);
    const offset=await cards.nth(index).evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2);});
    assert(offset<2,`Snap failed on card ${index+1}: ${offset}`);centered.push(offset);
    assert(await cards.nth(index).evaluate(el=>el.scrollHeight<=el.clientHeight),'Review text is clipped');
  }
  await page.keyboard.press('Home');await expect(cards.first()).toHaveAttribute('data-active','true');await page.waitForTimeout(750);
  // Exercise native touch dispatch rather than installing custom drag handlers.
  if(width<600){
    const cdp=await context.newCDPSession(page);
    const swipe=async(from,to)=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
      for(let i=1;i<=12;i++){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/12,y:from.y+(to.y-from.y)*i/12}]});
        await page.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const box=await track.boundingBox(),y=box.y+box.height/2;
    for(let index=1;index<4;index++){
      await swipe({x:width-40,y},{x:40,y});
      await page.waitForTimeout(750);
      const active=await cards.evaluateAll(nodes=>nodes.findIndex(el=>el.dataset.active==='true'));
      assert(active>=index,'Touch did not advance to the next review');
    }
    await expect(cards.last()).toHaveAttribute('data-active','true');
    const beforeY=await page.evaluate(()=>scrollY),beforeX=await track.evaluate(el=>el.scrollLeft);
    await swipe({x:width/2,y},{x:width/2,y:y-100});await page.waitForTimeout(750);
    assert((await page.evaluate(()=>scrollY))>beforeY,'Vertical scrolling was intercepted');
    assert(Math.abs((await track.evaluate(el=>el.scrollLeft))-beforeX)<2);
    await cdp.detach();
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>document.querySelector('#reviews').scrollIntoView());
  if(width<600)await page.locator('#reviews').screenshot({path:`test-results/reviews/${width}.png`});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert(await cards.evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).transform==='none'&&getComputedStyle(el).transitionDuration==='0s')));
  await track.focus();await page.keyboard.press('Home');await page.keyboard.press('Tab');
  await expect(cards.first()).toBeFocused();
  for(let index=1;index<4;index++){await page.keyboard.press('Tab');await expect(cards.nth(index)).toBeFocused();}
  await expect(cards.last()).toHaveAttribute('data-active','true');
  reports.push({width,positions,centered,touch:width<600,reducedMotion:true});
  console.log(`${width}px: palette, peeking, active card, snap, keyboard, reduced motion${width<600?', horizontal/vertical touch':''} passed`);
  await context.close();
}
await writeFile('test-results/reviews/results.json',JSON.stringify(reports,null,2));
}finally{await browser.close();}
