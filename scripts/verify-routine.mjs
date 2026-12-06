import assert from 'node:assert/strict';
import {chromium,webkit,expect} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const url=process.env.TEST_URL||'http://127.0.0.1:4177/beauty-of-joseon/';
const manifest=JSON.parse(await readFile('src/lib/routine-sequence.json','utf8'));
assert.equal(createHash('sha256').update(await readFile(manifest.source)).digest('hex'),manifest.sourceSha256);
await mkdir('test-results/routine',{recursive:true});
const reports=[];
const setup=async page=>{
  await page.goto(url);
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});
  await page.waitForFunction(()=>document.querySelector('#routine').dataset.scrollEnd);
};
const range=page=>page.locator('#routine').evaluate(el=>({start:+el.dataset.scrollStart,end:+el.dataset.scrollEnd,view:parseFloat(el.style.getPropertyValue('--routine-view'))}));
const jump=async(page,progress)=>{
  const {start,end}=await range(page);
  await page.evaluate(top=>scrollTo({top,behavior:'instant'}),start+(end-start)*progress);
  await page.waitForFunction(expected=>{
    const el=document.querySelector('.routine-canvas');
    return document.querySelector('#routine').dataset.sequenceState==='ready'&&Math.abs(+el.dataset.target-expected)<=1&&el.dataset.frame===el.dataset.target;
  },Math.round(Math.max(0,Math.min(1,progress))*(manifest.frameCount-1)),{timeout:20000});
};
for(const [name,type] of [['chrome',chromium],['webkit',webkit]]){
  if(process.env.TEST_BROWSERS&&!process.env.TEST_BROWSERS.split(',').includes(name))continue;
  const browser=await type.launch(name==='chrome'?{channel:'chrome',headless:true}:{headless:true});
  try{
    for(const width of process.env.TEST_WIDTHS?.split(',').map(Number)||[320,375,393,430]){
      const page=await browser.newPage({viewport:{width,height:852},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
      if(width===375)await page.addInitScript(()=>{window.createImageBitmap=undefined;});
      const requests=[],errors=[];
      page.on('request',request=>{if(/routine-sequence-optimized\/frame-/.test(request.url()))requests.push(request.url());});
      page.on('pageerror',error=>errors.push(error.message));
      await setup(page);
      assert.equal(requests.length,0,'Frames loaded during Hero instead of near routine');
      const bounds=await range(page);
      assert(Math.abs(bounds.end-bounds.start-bounds.view*1.8)<2);
      await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),bounds.start-800);
      await expect(page.locator('#routine')).toHaveAttribute('data-sequence-state','ready');
      assert(requests.length>0&&requests.length<=17,'Preload must be local, before section entry');
      const frames=[];
      for(const progress of [0,.1,.33,.5,.66,.9,1,.66,.33,0]){
        await jump(page,progress);
        const state=await page.locator('.routine-canvas').evaluate((el,capture)=>{
          const samples=[];
          if(capture){const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;for(let offset=0;offset<data.length;offset+=764)samples.push(data[offset],data[offset+1],data[offset+2]);}
          return {frame:+el.dataset.frame,cached:+el.dataset.cached,pending:+el.dataset.pending,compressedBytes:+el.dataset.compressedBytes,decoding:+el.dataset.decoding,width:el.width,height:el.height,pixels:el.toDataURL(),samples};
        },progress===0);
        assert(state.cached<=6&&state.pending<=2&&state.compressedBytes<=1024*1024&&state.decoding<=1&&state.width*state.height<=2806000);
        const bleed=await page.locator('.routine-canvas').evaluate(el=>{
          const box=el.getBoundingClientRect(),ctx=el.getContext('2d');
          const scale=el.width/el.clientWidth;
          const artHeight=parseFloat(getComputedStyle(el).getPropertyValue('--routine-art-height'))*scale;
          const seam=(el.width-artHeight*720/1776)/2;
          let difference=0,samples=0;
          if(seam>4){
            for(const x of [Math.floor(seam),Math.floor(el.width-seam)])for(let row=80;row<Math.min(artHeight,el.height)-60;row+=13){
              const pixels=ctx.getImageData(x-2,row,5,1).data;
              for(let channel=0;channel<3;channel++){difference+=Math.abs(pixels[channel]-pixels[16+channel]);samples++;}
            }
          }
          const edges=[1,el.width-2].flatMap(x=>[2,Math.floor(el.height/2),el.height-2].map(y=>[...ctx.getImageData(x,y,1,1).data]));
          const style=getComputedStyle(el.parentElement);
          return {x:box.x,width:box.width,seamDifference:samples?difference/samples:0,edges,padding:style.paddingLeft,border:style.borderLeftWidth,shadow:style.boxShadow};
        });
        assert(Math.abs(bleed.x)<1&&Math.abs(bleed.width-width)<1,'Canvas does not reach both viewport edges');
        assert.equal(bleed.padding,'0px');assert.equal(bleed.border,'0px');assert.equal(bleed.shadow,'none');
        assert(bleed.seamDifference<10,`Paper seam: ${JSON.stringify(bleed)}`);
        assert(bleed.edges.every(pixel=>pixel[3]===255&&pixel.slice(0,3).every(channel=>channel>100)),'Unpainted or black paper border');
        if(progress>0&&progress<1){const box=await page.locator('.routine-pin').boundingBox();assert(Math.abs(box.y)<2,`${name} pin moved: ${box.y}`);assert(box.height<=852);}
        const hash=createHash('sha256').update(state.pixels).digest('hex');delete state.pixels;
        frames.push({progress,...state,hash});
        if(progress===1)await page.screenshot({path:`test-results/routine/${name}-final-${width}.png`,scale:'css'});
      }
      assert.notEqual(frames[0].hash,frames[6].hash,'Canvas pixels did not change');
      const pixels=frames[0].samples,returned=frames.at(-1).samples;
      const meanDifference=pixels.reduce((sum,value,index)=>sum+Math.abs(value-returned[index]),0)/pixels.length;
      assert(meanDifference<1,`Reverse scrub visual difference: ${meanDifference}`);
      for(const frame of frames)delete frame.samples;
      await jump(page,.5);
      const paused=await page.locator('.routine-canvas').getAttribute('data-frame');
      await page.waitForTimeout(400);assert.equal(await page.locator('.routine-canvas').getAttribute('data-frame'),paused);
      const captions=await page.locator('.routine-step p').evaluateAll(nodes=>nodes.map(el=>{const board=el.closest('.routine-composition').getBoundingClientRect();return Math.round((el.getBoundingClientRect().top-board.top)/(board.height/990));}));
      assert.deepEqual(captions,[323,600,890]);
      await expect(page.locator('#routine video')).toHaveCount(0);
      await expect(page.locator('#routine .pin-spacer')).toHaveCount(1);
      assert(requests.every(path=>path.includes('/beauty-of-joseon/images/routine-sequence-optimized/')));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&getComputedStyle(document.body).overflow!=='hidden'));
      // Restore directly into the middle, without a scroll/metadata event.
      await page.reload();await page.waitForFunction(()=>document.querySelector('#routine').dataset.scrollEnd);
      await page.waitForFunction(count=>{const el=document.querySelector('.routine-canvas');return Math.abs(+el.dataset.frame-(count-1)/2)<3;},manifest.frameCount).catch(async error=>{throw new Error(`${error.message}: ${JSON.stringify(await page.evaluate(()=>({y:scrollY,state:document.querySelector('#routine').dataset,canvas:document.querySelector('.routine-canvas').dataset})))}`);});
      // A minor height change must not change this instance's scroll distance.
      const before=await range(page);await page.setViewportSize({width,height:790});await page.waitForTimeout(400);
      const after=await range(page);assert.equal(after.end-after.start,before.end-before.start);
      await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);await jump(page,.66);
      const landscape=await range(page);assert(landscape.view<=390);
      await expect(page.locator('#routine .pin-spacer')).toHaveCount(1);
      if(name==='chrome'&&width===393){
        await page.setViewportSize({width,height:852});await page.waitForTimeout(400);await jump(page,.3);
        const session=await page.context().newCDPSession(page);
        const swipe=async(from,to)=>{
          await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width*.75,y:from}]});
          for(let index=1;index<=10;index++){
            await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:width*.75,y:from+(to-from)*index/10}]});
            await page.waitForTimeout(25);
          }
          await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await page.waitForTimeout(400);
        };
        const before=+(await page.locator('.routine-canvas').getAttribute('data-target'));
        await swipe(650,450);
        assert(+(await page.locator('.routine-canvas').getAttribute('data-target'))>before,'Native touch did not advance sequence');
        const advanced=+(await page.locator('.routine-canvas').getAttribute('data-target'));
        await swipe(400,600);
        assert(+(await page.locator('.routine-canvas').getAttribute('data-target'))<advanced,'Reverse native touch did not reverse sequence');
        await session.detach();
      }
      await page.setViewportSize({width,height:852});await page.waitForTimeout(400);await jump(page,1);
      const nextTop=await page.locator('#reviews').evaluate(el=>el.getBoundingClientRect().top);
      assert(Math.abs(nextTop-(await range(page)).view)<3,'Empty gap after pin');
      await jump(page,1.2);const released=await page.locator('.routine-pin').boundingBox();assert(released.y<0,'Pin did not release');
      await page.emulateMedia({reducedMotion:'reduce'});
      await expect(page.locator('#routine .pin-spacer')).toHaveCount(0);
      await expect(page.locator('#routine')).not.toHaveClass(/scrub-active/);
      assert(Math.abs(await page.locator('#routine').evaluate(el=>el.getBoundingClientRect().height)-990*Math.min(1,width/393))<.1);
      assert.equal(await page.locator('.routine-canvas').evaluate(el=>getComputedStyle(el).opacity),'0');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>document.querySelector('#routine .pin-spacer'));
      await expect(page.locator('#routine .pin-spacer')).toHaveCount(1);await jump(page,.5);
      assert.deepEqual(errors,[]);
      reports.push({browser:name,width,frames,captions,requests:requests.length,orientation:true,restoration:true});
      console.log(`${name} ${width}px: canvas pixels forward/reverse, pause, pin/release, bounded cache, reload, resize, captions and reduced motion passed`);
      await page.close();
    }
    // Simulate a stable small viewport while the visible browser area grows.
    const toolbar=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
    await toolbar.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
      const style=document.createElement('style');style.textContent='#routine .routine-viewport-measure{height:740px}';document.head.append(style);
    }));
    await setup(toolbar);await jump(toolbar,.5);
    const initial=await range(toolbar);
    await toolbar.setViewportSize({width:393,height:920});await toolbar.waitForTimeout(350);
    await jump(toolbar,.6);
    const expanded=await toolbar.locator('.routine-canvas').boundingBox();
    assert.equal(expanded.width,393);assert(expanded.height>=920,'Paper does not cover expanded visible viewport');
    const stable=await range(toolbar);assert.equal(stable.end-stable.start,initial.end-initial.start);
    await jump(toolbar,1);
    const nextHeading=await toolbar.locator('#reviews h2').evaluate(el=>{const box=el.getBoundingClientRect();const hit=document.elementFromPoint(box.x+20,box.y+10);return hit===el||el.contains(hit);});
    assert(nextHeading,'Paper layer overlaps the section after pin release');await toolbar.close();
    const reduced=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'});
    const requests=[];reduced.on('request',request=>{if(/routine-sequence-optimized\/frame-/.test(request.url()))requests.push(request.url());});
    await reduced.goto(url);await reduced.locator('#routine').scrollIntoViewIfNeeded();await reduced.waitForTimeout(250);
    assert.equal(requests.length,0);await expect(reduced.locator('#routine .pin-spacer')).toHaveCount(0);await reduced.close();
    const nojs=await browser.newPage({viewport:{width:393,height:852},javaScriptEnabled:false});
    await nojs.goto(url);
    assert.equal(await nojs.locator('#routine').evaluate(el=>el.getBoundingClientRect().height),990);
    assert(await nojs.locator('.routine-poster').evaluate(el=>el.complete&&el.naturalWidth===600));
    await nojs.close();
    for(const failure of ['no-canvas','missing-frames']){
      const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'no-preference'});
      if(failure==='no-canvas')await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
      else await page.route('**/routine-sequence-optimized/frame-*.webp',route=>route.abort());
      await page.goto(url);await page.locator('#routine').scrollIntoViewIfNeeded();
      await expect(page.locator('#routine')).toHaveAttribute('data-sequence-state','error',{timeout:15000});
      await expect(page.locator('#routine .pin-spacer')).toHaveCount(0);
      assert(await page.locator('.routine-poster').evaluate(el=>el.complete&&el.naturalWidth===600));
      await page.locator('#reviews').scrollIntoViewIfNeeded();await expect(page.locator('#reviews')).toBeInViewport();await page.close();
    }
    const slow=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'no-preference'});
    await slow.route('**/routine-sequence-optimized/frame-*.webp',async route=>{await new Promise(resolve=>setTimeout(resolve,180));await route.continue().catch(()=>{});});
    await setup(slow);await jump(slow,.25);
    const original=await slow.locator('.routine-canvas').getAttribute('data-frame');
    const {start,end}=await range(slow);await slow.evaluate(top=>scrollTo({top,behavior:'instant'}),start+(end-start)*.75);
    await slow.waitForTimeout(70);assert.equal(await slow.locator('.routine-canvas').getAttribute('data-frame'),original,'Canvas cleared during a cache miss');
    await jump(slow,.75);await jump(slow,.1);await slow.close();
    console.log(`${name}: static fallback, no-canvas, missing resources, reduced-motion initial load and slow network passed`);
  }finally{await browser.close();}
}
await writeFile('test-results/routine/results.json',JSON.stringify(reports,null,2));
