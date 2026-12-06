import {spawnSync} from 'node:child_process';
import {mkdir,readFile,stat,writeFile,readdir,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const directory='public/images/routine-sequence-mobile';
const frameCount=90;
await mkdir(directory,{recursive:true});
const encoded=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',[
  '-hide_banner','-loglevel','error','-y','-i','public/videos/routine.mp4',
  '-an','-vf','fps=15/2:start_time=0,scale=600:-2:flags=lanczos',
  '-frames:v',String(frameCount),'-c:v','libwebp','-quality','80',
  '-compression_level','6',`${directory}/frame-%03d.webp`,
],{stdio:'inherit'});
if(encoded.error)throw encoded.error;
if(encoded.status!==0)throw new Error('FFmpeg could not extract the routine sequence');
for(const file of await readdir(directory))if(/^frame-\d{3}\.webp$/.test(file)&&Number(file.slice(6,9))>frameCount)await unlink(`${directory}/${file}`);
let bytes=0;
for(let index=1;index<=frameCount;index++)bytes+=(await stat(`${directory}/frame-${String(index).padStart(3,'0')}.webp`)).size;
await writeFile(`${directory}/poster.webp`,await readFile(`${directory}/frame-090.webp`));
const paper=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',[
  '-hide_banner','-loglevel','error','-y','-i',`${directory}/poster.webp`,
  '-vf','crop=600:94:0:890','-frames:v','1','-c:v','libwebp','-quality','80',`${directory}/paper-strip.webp`,
],{stdio:'inherit'});
if(paper.error)throw paper.error;
if(paper.status!==0)throw new Error('FFmpeg could not extract the blank paper strip');
const manifest={directory:'images/routine-sequence-mobile',frameCount,width:600,height:1480,fps:7.5,sourceDuration:12.041667,bytes,posterBytes:(await stat(`${directory}/poster.webp`)).size,sourceSha256:createHash('sha256').update(await readFile('public/videos/routine.mp4')).digest('hex')};
await writeFile('src/lib/routine-sequence.json',JSON.stringify(manifest,null,2)+'\n');
console.log(manifest);
