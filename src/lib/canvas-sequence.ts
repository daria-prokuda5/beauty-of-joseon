import {publicAsset} from './assets';
import manifest from './routine-sequence.json';
import {drawRoutinePaper} from './routine-paper';

type Frame={source:CanvasImageSource;width:number;height:number;release:()=>void};
const DECODED_LIMIT=6,COMPRESSED_LIMIT=1024*1024;

export function canvasSequence(canvas:HTMLCanvasElement,onDraw:()=>void,onError:()=>void,onReset:()=>void){
  let context:CanvasRenderingContext2D|null;
  try{context=canvas.getContext('2d',{alpha:false});}catch{return null;}
  if(!context)return null;
  const cache=new Map<number,Frame>(),blobs=new Map<number,Blob>();
  const pending=new Map<number,AbortController>(),attempts=new Map<number,number>();
  let target=0,direction=1,drawn=-1,raf=0,retry=0,idle=0,decoding=false,enabled=false,disposed=false;
  let artHeight=990,pixelArtHeight=990,paperColor='',generation=0;
  const ordered=(radius:number)=>{
    const indices=[target];
    for(let i=1;i<=radius;i++)indices.push(target+i*direction,target-i*direction);
    return indices.filter(index=>index>=0&&index<manifest.frameCount);
  };
  const nearby=()=>ordered(3).slice(0,DECODED_LIMIT);
  const byteSize=()=>[...blobs.values()].reduce((sum,blob)=>sum+blob.size,0);
  function diagnostics(){
    for(const [key,value] of Object.entries({cached:cache.size,pending:pending.size,target,compressedBytes:byteSize(),decoding:Number(decoding)})){
      if(canvas.dataset[key]!==String(value))canvas.dataset[key]=String(value);
    }
  }
  function trim(){
    while(cache.size>DECODED_LIMIT){const key=[...cache.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0];cache.get(key)!.release();cache.delete(key);}
    for(const key of blobs.keys())if(Math.abs(key-target)>16)blobs.delete(key);
    while(byteSize()>COMPRESSED_LIMIT){const key=[...blobs.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0];blobs.delete(key);}
    diagnostics();
  }
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(render);}
  function render(){
    raf=0;if(disposed||!enabled)return;
    pump();
    const frame=cache.get(target);
    if(!frame||drawn===target)return;
    try{
      drawRoutinePaper(context!,frame.source,frame.width,frame.height,canvas.width,canvas.height,pixelArtHeight,paperColor);
      drawn=target;canvas.dataset.frame=String(drawn);onDraw();
    }catch{onError();}
  }
  async function decode(blob:Blob):Promise<Frame>{
    if(typeof createImageBitmap==='function'){
      try{const bitmap=await createImageBitmap(blob);return {source:bitmap,width:bitmap.width,height:bitmap.height,release:()=>bitmap.close()};}catch{/* Image.decode fallback for Safari. */}
    }
    const url=URL.createObjectURL(blob),image=new Image();
    try{image.src=url;await image.decode();return {source:image,width:image.naturalWidth,height:image.naturalHeight,release:()=>image.removeAttribute('src')};}
    finally{URL.revokeObjectURL(url);}
  }
  async function decodeFrame(index:number){
    const blob=blobs.get(index);if(!blob||decoding)return;
    decoding=true;const epoch=generation;diagnostics();
    try{
      const frame=await decode(blob);
      if(disposed||!enabled||epoch!==generation||!nearby().includes(index)){frame.release();return;}
      cache.set(index,frame);trim();if(index===target)schedule();
    }catch{
      if(!disposed&&enabled&&epoch===generation){blobs.delete(index);attempts.set(index,(attempts.get(index)||0)+1);if(index===target&&(attempts.get(index)||0)>=2)onError();}
    }finally{decoding=false;diagnostics();pump();}
  }
  function pumpDecode(){
    if(decoding||disposed||!enabled)return;
    if(blobs.has(target)&&!cache.has(target)){clearTimeout(idle);idle=0;void decodeFrame(target);return;}
    if(idle)return;
    const index=nearby().find(index=>blobs.has(index)&&!cache.has(index));
    if(index!==undefined)idle=window.setTimeout(()=>{idle=0;if(!disposed&&enabled&&nearby().includes(index))void decodeFrame(index);},32);
  }
  async function load(index:number){
    const controller=new AbortController();pending.set(index,controller);diagnostics();
    let timedOut=false;const timeout=window.setTimeout(()=>{timedOut=true;controller.abort();},6000);
    try{
      const response=await fetch(publicAsset(`${manifest.directory}/frame-${String(index+1).padStart(3,'0')}.webp`),{signal:controller.signal});
      if(!response.ok)throw new Error(`Frame ${index}: ${response.status}`);
      const blob=await response.blob();
      if(disposed||!enabled||controller.signal.aborted||Math.abs(index-target)>16)return;
      blobs.set(index,blob);trim();pumpDecode();
    }catch{
      if(!disposed&&enabled&&(!controller.signal.aborted||timedOut)){
        attempts.set(index,(attempts.get(index)||0)+1);
        if(index===target){if((attempts.get(index)||0)>=2)onError();else {clearTimeout(retry);retry=window.setTimeout(()=>{retry=0;pump();},500);}}
      }
    }finally{clearTimeout(timeout);pending.delete(index);diagnostics();pump();}
  }
  function pump(){
    if(disposed||!enabled)return;
    pumpDecode();
    for(const index of ordered(16)){
      if(pending.size>=2)break;
      if(blobs.has(index)||pending.has(index)||(attempts.get(index)||0)>=(index===target?2:1)||(index===target&&retry))continue;
      // Critical frames may displace distant compressed data; background
      // preloading stops before the byte budget to avoid eviction/refetch loops.
      if(byteSize()>COMPRESSED_LIMIT*.85&&!nearby().includes(index))continue;
      void load(index);
    }
  }
  function suspend(){
    enabled=false;generation++;clearTimeout(retry);clearTimeout(idle);retry=0;idle=0;
    for(const controller of pending.values())controller.abort();
    for(const frame of cache.values())frame.release();cache.clear();blobs.clear();diagnostics();
  }
  return {
    seek(progress:number){
      const next=Math.round(Math.max(0,Math.min(1,progress))*(manifest.frameCount-1));if(next===target)return;
      direction=next>target?1:-1;target=next;clearTimeout(retry);retry=0;clearTimeout(idle);idle=0;
      trim();schedule();
    },
    activate(){enabled=true;schedule();pump();},suspend,
    resize(){
      if(disposed)return;
      const cssWidth=canvas.clientWidth,cssHeight=canvas.clientHeight;
      const dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2800000/(cssWidth*cssHeight)));
      const width=Math.round(cssWidth*dpr),height=Math.round(cssHeight*dpr),style=getComputedStyle(canvas);
      const nextArtHeight=parseFloat(style.getPropertyValue('--routine-art-height'))||990;
      pixelArtHeight=nextArtHeight*width/cssWidth;paperColor=style.getPropertyValue('--color-media-bg').trim();
      if(canvas.width!==width||canvas.height!==height||artHeight!==nextArtHeight){onReset();artHeight=nextArtHeight;canvas.width=width;canvas.height=height;drawn=-1;delete canvas.dataset.frame;schedule();}
    },
    destroy(){disposed=true;cancelAnimationFrame(raf);suspend();canvas.width=1;canvas.height=1;},
  };
}
