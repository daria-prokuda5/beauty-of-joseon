import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,access} from 'node:fs/promises';
const url=process.env.TEST_URL||'http://127.0.0.1:4182/beauty-of-joseon/';
const dir='test-results/mobile-hero-fix';await mkdir(dir,{recursive:true});
// Conservative outline of the bottle in the unchanged 724x1236 final frame.
const bottle=[[448,387],[593,429],[586,510],[560,581],[350,1143],[318,1160],[154,1104],[143,1072],[355,533],[404,514]];
const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function overlaps(rect,poly){const corners=[[rect.x,rect.y],[rect.right,rect.y],[rect.right,rect.bottom],[rect.x,rect.bottom]];if(corners.some(p=>inside(p,poly))||poly.some(p=>p[0]>=rect.x&&p[0]<=rect.right&&p[1]>=rect.y&&p[1]<=rect.bottom))return true;return corners.some((a,i)=>poly.some((c,j)=>{const b=corners[(i+1)%4],d=poly[(j+1)%poly.length];return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;}));}
for(const [name,type]of [['chrome',chromium],['webkit',webkit]]){
 if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
 const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
 try{
  for(const [width,height,safe]of [[320,568],[375,667],[390,844],[393,852],[430,932],[320,500],[375,568],[390,568],[393,600],[430,650],[390,650,true]]){
   if(name==='chrome'&&process.env.TEST_CHROME_INTERACTIONS_ONLY)continue;
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);await expect(page.locator('.hero')).toHaveAttribute('data-hero-visible','true');
   if(safe)await page.addStyleTag({content:':root{--site-header-height:100px}.hero .hero-cta{bottom:46px}'});
   const data=await page.locator('.hero').evaluate(el=>{
    const r=n=>{const b=n.getBoundingClientRect();return{x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
    const v=el.querySelector('video'),s=getComputedStyle(v),h=el.querySelector('h1'),c=el.querySelector('.hero-cta'),identity=el.querySelector('.product-identity');
    const text=[...el.querySelectorAll('.mobile-hero-heading,.hero-description,.product-identity')].flatMap(n=>{const range=document.createRange();range.selectNodeContents(n);return[...range.getClientRects()].filter(b=>b.width&&b.height).map(b=>({x:b.x,y:b.y,right:b.right,bottom:b.bottom}));});
    return{hero:r(el),video:r(v),cta:r(c),position:s.objectPosition,fit:s.objectFit,transform:s.transform,poster:v.poster,heading:getComputedStyle(h).fontSize,description:getComputedStyle(el.querySelector('.hero-description')).fontSize,identity:getComputedStyle(identity).fontSize,text,desktopHidden:getComputedStyle(el.querySelector('.desktop-hero-heading')).display==='none',overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.deepEqual(data.video,data.hero);assert.equal(data.fit,'cover');assert.equal(data.transform,'none');assert(data.desktopHidden&&!data.overflow);assert(data.cta.bottom<=height-(safe?46:20)+.1&&data.cta.y>data.hero.y&&data.cta.height>=44);
   assert(Math.abs(parseFloat(data.heading)-(height<=700?Math.min(28,Math.max(25,width*.072)):Math.min(30,Math.max(26,width*.0763))))<.01);
   const scale=Math.max(data.video.width/724,data.video.height/1236),pos=data.position.split(' ').map(parseFloat),ox=data.video.x+(data.video.width-724*scale)*pos[0]/100,oy=data.video.y+(data.video.height-1236*scale)*pos[1]/100;
   const polygon=bottle.map(([x,y])=>[ox+x*scale,oy+y*scale]);
   assert(!overlaps(data.cta,polygon),`CTA intersects bottle at ${width}x${height}`);
   for(const text of data.text)assert(!overlaps(text,polygon),`Text intersects bottle at ${width}x${height}${safe?' safe areas':''}`);
   assert(data.poster.endsWith('hero-mobile.webp'));assert.deepEqual(errors,[]);await page.screenshot({path:`${dir}/${name}-${width}-${height}${safe?'-safe':''}.png`});
   await page.locator('.hero-cta').click();await expect(page.locator('.flow-cart')).toBeVisible();await page.close();console.log(`${name} ${width}x${height}${safe?' simulated safe areas':''}: original typography, framing, text/bottle clearance and CTA passed`);
  }
  // Desktop pixels must remain identical to the pre-fix version.
  if(name==='chrome'&&!process.env.TEST_CHROME_INTERACTIONS_ONLY)for(const width of [1440,1920]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});await page.goto(url);await page.evaluate(()=>document.fonts.ready);const png=await page.locator('.hero').screenshot({path:`${dir}/desktop-after-${width}.png`});
   if(await access(`${dir}/desktop-before-${width}.png`).then(()=>true,()=>false))assert(png.equals(await readFile(`${dir}/desktop-before-${width}.png`)),'Desktop changed');await page.close();
  }
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto(url,{waitUntil:'domcontentloaded'});
  await expect(page.locator('.hero')).toHaveAttribute('data-hero-phase',name==='chrome'?'transition':'final',{timeout:10000});await page.setViewportSize({width:393,height:852});
  await expect(page.locator('.hero video')).toHaveAttribute('data-video-variant','mobile');await expect(page.locator('.hero-cta')).toBeVisible();
  await expect.poll(()=>page.locator('.hero-cta').evaluate(el=>getComputedStyle(el).transform)).toBe('none');await page.close();
  console.log(`${name}: no desktop animation styles leak into mobile`);
  if(name==='chrome'){
   const p=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await p.goto(url,{waitUntil:'domcontentloaded'});
   const v=p.locator('.hero video');await expect.poll(()=>v.evaluate(v=>v.currentTime)).toBeGreaterThan(.2);await expect(p.locator('.hero')).toHaveAttribute('data-hero-visible','false');await expect(p.locator('.hero')).toHaveAttribute('data-hero-visible','true',{timeout:10000});assert(await v.evaluate(v=>v.currentTime>=3.5));await expect.poll(()=>v.evaluate(v=>v.ended),{timeout:10000}).toBe(true);
   const end=await v.evaluate(v=>({time:v.currentTime,src:v.currentSrc,width:v.videoWidth,height:v.videoHeight,loop:v.loop}));assert(end.src.includes('Adobe%20Express%202026-12-07%2000.20.10.mp4'));assert.equal(end.loop,false);assert.deepEqual([end.width,end.height],[724,1236]);
   await p.evaluate(()=>scrollTo({top:1000,behavior:'instant'}));await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));assert.equal(await v.evaluate(v=>v.currentTime),end.time);await p.close();console.log('Mobile native video, 3.5s reveal, non-looping playback and retained final frame passed');
  }
 }finally{await browser.close();}
}
