import { stat } from 'node:fs/promises';

const missing = [];
for(const file of ['firstphoto.png','secondphoto.png','thirdphoto.png']){
  const path=`public/images/${file}`;
  if(!(await stat(path).catch(()=>null))?.size)missing.push(path);
}
for(const file of ['kling_20261206_VIDEO_Create_a_s_1319_0.mp4','routine-scrub.mp4','posters/hero-new.png',
  'Adobe Express 2026-12-07 00.57.43.mp4','Adobe Express 2026-12-07 00.28.27.mp4','Adobe Express 2026-12-07 00.20.10.mp4',
  'posters/hero-desktop.png','posters/hero-mobile.webp','posters/texture-desktop.webp']){
  const path=`public/videos/${file}`;
  const item=await stat(path).catch(()=>null);
  if(!item?.isFile()||!item.size)missing.push(path);
}
for (const slot of ['hero', 'history', 'routine', 'ginseng', 'niacinamide', 'adenosine', 'texture']) {
  const path = `public/videos/${slot}.mp4`;
  const file = await stat(path).catch(() => null);
  if (!file?.isFile() || file.size === 0) missing.push(path);
}
for(const name of ['cleanse','apply','finish']){
  const path=`public/images/routine-illustrations/${name}.webp`;
  if(!(await stat(path).catch(()=>null))?.size)missing.push(path);
}
if (missing.length) {
  console.error(`Missing required video files:\n${missing.join('\n')}`);
  process.exitCode = 1;
} else console.log('All required MP4 files and posters are present.');
