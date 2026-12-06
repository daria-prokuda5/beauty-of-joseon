import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const siteUrl = process.env.TEST_URL || 'http://127.0.0.1:4173/beauty-of-joseon/';
const prefix = new URL(siteUrl).pathname.replace(/\/$/, '');
// The pinned ingredient composition is covered by verify-ingredient-transition.mjs.
const slots = ['hero', 'history', 'texture'];
const once = ['hero', 'history'];
const browser = await chromium.launch({ channel:'chrome', headless:true });
const reports = [];
const selector = slot => `video[data-video-slot="${slot}"]`;
try {
  await mkdir('test-results',{recursive:true});
  for (const width of [393, 1440]) {
    const page = await browser.newPage({viewport:{width,height:852}, reducedMotion:'no-preference'});
    const errors = [];
    page.on('pageerror', error=>errors.push(error.message));
    page.on('response', response=>{ if(response.status()>=400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto(siteUrl);
    await page.waitForFunction(() => {
      const hero = document.querySelector('[data-video-slot="hero"]');
      return hero && !hero.paused && hero.currentTime > 0;
    });
    await page.evaluate(() => {
      window.testHero = document.querySelector('[data-video-slot="hero"]');
      window.heroReloads = 0;
      window.testHero.addEventListener('loadstart',()=>window.heroReloads++);
    });
    const media = [];
    for (const slot of slots) {
      const video = page.locator(selector(slot));
      await video.scrollIntoViewIfNeeded();
      await page.waitForFunction(slot => {
        const video = document.querySelector(`video[data-video-slot="${slot}"]`);
        return !video.paused && video.currentTime > 0 && video.videoWidth > 0;
      }, slot);
      const info = await video.evaluate(video => {
        const r = video.getBoundingClientRect();
        return {src:video.getAttribute('src'), poster:video.poster, width:r.width, height:r.height,
          intrinsicWidth:video.videoWidth, intrinsicHeight:video.videoHeight, fit:getComputedStyle(video).objectFit,
          muted:video.muted, inline:video.playsInline, loop:video.loop, controls:video.controls};
      });
      assert.equal(info.src, `${prefix}/videos/${slot==='hero'?'Adobe Express 2026-12-06 18.33.34':slot}.mp4`);
      assert(info.muted && info.inline && info.loop===!once.includes(slot) && !info.controls);
      if(width===393) {
        if(slot!=='history') {
          const expected = slot==='hero' ? [393,852] : slot==='routine' ? [393,990] : slot==='texture' ? [393,910] : [311,243];
          assert.deepEqual([info.width,info.height],expected);
        }
      }
      media.push({slot,...info});
      if(once.includes(slot)) {
        await page.waitForFunction(slot=> {
          const v=document.querySelector(`video[data-video-slot="${slot}"]`);
          return v.paused && Math.abs(v.duration-v.currentTime)<.1;
        },slot,{timeout:20000});
        await page.locator('footer').scrollIntoViewIfNeeded();
        await video.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        assert(await video.evaluate(v=>v.paused && Math.abs(v.duration-v.currentTime)<.1),`${slot} restarted after completion`);
        if(width===393) await page.locator(slot==='hero'?'.hero':slot==='history'?'#story':'#routine').screenshot({path:`test-results/${slot}-completed-393.png`});
      } else {
        await page.locator('footer').scrollIntoViewIfNeeded();
        await page.waitForFunction(slot => document.querySelector(`video[data-video-slot="${slot}"]`).paused,slot);
        const pausedAt = await video.evaluate(video=>video.currentTime);
        await page.waitForTimeout(250);
        assert(Math.abs(await video.evaluate(video=>video.currentTime)-pausedAt)<0.1);
        await video.scrollIntoViewIfNeeded();
        await page.waitForFunction(slot=>!document.querySelector(`video[data-video-slot="${slot}"]`).paused,slot);
      }
    }
    const hero = await page.evaluate(()=>({same:window.testHero===document.querySelector('[data-video-slot="hero"]'),reloads:window.heroReloads,paused:window.testHero.paused}));
    assert(hero.same && hero.reloads===0 && hero.paused,JSON.stringify(hero));
    if(width===393) {
      const captions=await page.locator('.routine-step p').evaluateAll(elements=>elements.map(el=>{const board=el.closest('.routine-composition').getBoundingClientRect();return Math.round((el.getBoundingClientRect().top-board.top)/(board.height/990));}));
      assert.deepEqual(captions,[323,600,890]);
      assert.equal(await page.locator('.routine-step img').count(),0);
      assert.equal(await page.locator('#routine video').count(),0);
      assert.equal(await page.locator('#routine canvas').count(),1);
    }
    for(const target of ['#hero-title','.hero-cta','#texture-title','.texture-cta']) {
      await page.locator(target).scrollIntoViewIfNeeded();
      // ScrollTrigger releases its pin on the next animation frame. Wait for
      // that visible result before hit testing a section outside the pin.
      await page.waitForFunction(selector=> {
        const el=document.querySelector(selector);
        const r=el.getBoundingClientRect();
        const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return top===el || el.contains(top);
      },target,{timeout:3000});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.paused && !v.hasAttribute('src')));
    assert.deepEqual(errors,[]);
    reports.push({width,hero,media,errors,reducedMotionToggle:true});
    await page.close();
  }
  const reduced = await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'});
  const mp4Requests = [];
  reduced.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.mp4'))mp4Requests.push(req.url());});
  await reduced.goto(siteUrl,{waitUntil:'networkidle'});
  await reduced.locator('.texture').scrollIntoViewIfNeeded();
  assert(await reduced.locator('video').evaluateAll(videos=>videos.every(v=>v.paused && !v.hasAttribute('src') && v.poster)));
  assert.deepEqual(mp4Requests,[]);
  await reduced.close();
  await mkdir('test-results',{recursive:true});
  await writeFile('test-results/videos.json',JSON.stringify(reports,null,2));
  console.log('Video playback, visibility, basePath, geometry, overlays and reduced-motion checks passed.');
} finally { await browser.close(); }
