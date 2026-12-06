import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const siteUrl = process.env.TEST_URL || 'http://127.0.0.1:3000/';
try {
  for (const width of [393, 320, 375, 430, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 852 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const response = await page.goto(siteUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const report = await page.evaluate(async () => {
      const images = await Promise.all([...document.images].map(async img => {
        await img.decode().catch(() => {});
        const r = img.getBoundingClientRect();
        return { src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0, width: r.width, height: r.height, x:r.x, y:r.y };
      }));
      const posters = await Promise.all([...document.querySelectorAll('video')].map(async video => {
        const response = await fetch(video.poster);
        const r = video.getBoundingClientRect();
        return { slot: video.dataset.videoSlot, loaded: response.ok && (await response.blob()).size > 0, width: r.width, height: r.height, x:r.x,y:r.y, hasSource:!!video.getAttribute('src'), autoplay:video.autoplay };
      }));
      const paper = getComputedStyle(document.querySelector('.paper')).backgroundImage;
      const paperUrl = paper.match(/url\(["']?(.*?)["']?\)/)?.[1];
      const paperLoaded = paperUrl ? (await fetch(paperUrl)).ok : false;
      return {
        paperLoaded,
        width: innerWidth, documentWidth:document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
        sections: [...document.querySelectorAll('main > section, main > footer')].map(el => { const r=el.getBoundingClientRect(); return {name:el.id || el.classList[0],y:r.y,height:r.height}; }),
        images, posters, purchaseDisabled: document.querySelector('.purchase-cta').disabled,
      };
    });
    if (response.status() !== 200 || errors.length || !report.paperLoaded || report.documentWidth > width || report.images.some(i => !i.loaded) || report.posters.some(p=>!p.loaded || p.hasSource || p.autoplay) || report.purchaseDisabled) throw new Error(JSON.stringify({width,errors,report}));
    if (width === 393) {
      if (report.sections.map(section=>section.name).join(',') !== 'hero,story,ingredients,texture,routine,reviews,faq,purchase,footer') throw new Error('Landing section order changed');
      await page.locator('.texture-cta').click();
      if (await page.evaluate(() => location.hash) !== '#cart') throw new Error('Buy button did not open the cart');
      await page.goto(siteUrl);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.menu-trigger').click();
      if (!await page.locator('.flow-menu-links').isVisible()) throw new Error('Menu did not open');
      await page.locator('.close-flow').click();
    }
    if (width === 393 || width === 1440) await page.screenshot({path:`test-results/home-${width}.png`,fullPage:true});
    results.push({ status: response.status(), errors, ...report });
    await page.close();
  }
  await writeFile('test-results/verification.json', JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(({width,documentWidth,height,sections})=>({width,documentWidth,height,sections})),null,2));
} finally { await browser.close(); }
