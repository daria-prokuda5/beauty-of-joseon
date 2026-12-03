import { stat } from 'node:fs/promises';

const missing = [];
for (const slot of ['hero', 'history', 'routine', 'ginseng', 'niacinamide', 'adenosine', 'texture']) {
  const path = `public/videos/${slot}.mp4`;
  const file = await stat(path).catch(() => null);
  if (!file?.isFile() || file.size === 0) missing.push(path);
}
if (missing.length) {
  console.error(`Missing required video files:\n${missing.join('\n')}`);
  process.exitCode = 1;
} else console.log('All seven required MP4 files are present.');
