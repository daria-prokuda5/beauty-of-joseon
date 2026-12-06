import { stat, readFile, readdir } from 'node:fs/promises';

const missing = [];
for(const file of ['kling_20261206_VIDEO_Create_a_s_1319_0.mp4','routine-scrub.mp4','posters/hero-new.png']){
  const path=`public/videos/${file}`;
  const item=await stat(path).catch(()=>null);
  if(!item?.isFile()||!item.size)missing.push(path);
}
for (const slot of ['hero', 'history', 'routine', 'ginseng', 'niacinamide', 'adenosine', 'texture']) {
  const path = `public/videos/${slot}.mp4`;
  const file = await stat(path).catch(() => null);
  if (!file?.isFile() || file.size === 0) missing.push(path);
}
const sequence=JSON.parse(await readFile('src/lib/routine-sequence.json','utf8'));
const frames=(await readdir('public/images/routine-sequence')).filter(file=>/^frame-\d{3}\.webp$/.test(file));
if(frames.length!==sequence.frameCount)missing.push('routine sequence: incorrect frame count');
let bytes=0;
for(let index=1;index<=sequence.frameCount;index++){
  const path=`public/images/routine-sequence/frame-${String(index).padStart(3,'0')}.webp`;
  const file=await stat(path).catch(()=>null);
  if(!file?.size)missing.push(path);else bytes+=file.size;
}
if(bytes!==sequence.bytes)missing.push('routine sequence: incorrect total size');
if((await stat('public/images/routine-sequence/poster.webp').catch(()=>null))?.size!==sequence.posterBytes)missing.push('routine sequence: final poster');
if(!(await stat('public/images/routine-sequence/paper-strip.webp').catch(()=>null))?.size)missing.push('routine sequence: blank paper strip');
if (missing.length) {
  console.error(`Missing required video files:\n${missing.join('\n')}`);
  process.exitCode = 1;
} else console.log('All required MP4 files and posters are present.');
