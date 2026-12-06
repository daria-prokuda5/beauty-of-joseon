import { stat } from 'node:fs/promises';

const missing = [];
for(const file of ['kling_20261206_VIDEO_Create_a_s_1319_0.mp4','routine-scrub.mp4','posters/hero-new.png',
  'kling_20261207_VIDEO_A_smooth_5_1366_0.mp4','kling_20261207_VIDEO_A_5_second_1441_0.mp4','kling_20261207_VIDEO_A_smooth_5_1372_0.mp4',
  'posters/hero-desktop.webp','posters/hero-mobile.webp','posters/texture-desktop.webp']){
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
