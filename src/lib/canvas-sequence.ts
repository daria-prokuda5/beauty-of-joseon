import {publicAsset} from './assets';
import manifest from './routine-sequence.json';
import {drawRoutinePaper} from './routine-paper';

type Frame={source:CanvasImageSource;width:number;height:number;release:()=>void};
const CONCURRENCY=2;

/** At most 8 cached + 2 in-flight images; compressed HTTP cache is separate. */
export function canvasSequence(canvas:HTMLCanvasElement,onDraw:()=>void,onError:()=>void,onReset:()=>void){
  let context:CanvasRenderingContext2D|null;
  try{context=canvas.getContext('2d',{alpha:false});}catch{return null;}
  if(!context)return null;
  const cache=new Map<number,Frame>();
  const pending=new Map<number,AbortController>();
  const attempts=new Map<number,number>();
  let target=0,direction=1,drawn=-1,raf=0,retry=0,enabled=false,disposed=false,artHeight=990,pixelArtHeight=990,paperColor='';

  function diagnostics(){
    canvas.dataset.cached=String(cache.size);
    canvas.dataset.pending=String(pending.size);
    canvas.dataset.target=String(target);
  }
  function neighbours(){
    return [0,direction,-direction,2*direction,-2*direction,3*direction,-3*direction,4*direction]
      .map(offset=>target+offset).filter((index,i,all)=>index>=0&&index<manifest.frameCount&&all.indexOf(index)===i);
  }
  function evict(){
    // Retain recently decoded frames for reverse scrolling, within a hard cap.
    while(cache.size>8){
      const index=[...cache.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0];
      cache.get(index)!.release();cache.delete(index);
    }
    diagnostics();
  }
  function render(){
    raf=0;
    if(disposed)return;
    pump();
    const frame=cache.get(target);
    if(!frame||drawn===target)return; // Keep the previous pixels while loading.
    try{
      drawRoutinePaper(context!,frame.source,frame.width,frame.height,canvas.width,canvas.height,pixelArtHeight,paperColor);
      drawn=target;canvas.dataset.frame=String(drawn);onDraw();
    }catch{onError();}
  }
  function schedule(){if(!raf&&!disposed)raf=requestAnimationFrame(render);}
  async function decode(blob:Blob,signal:AbortSignal):Promise<Frame>{
    if(typeof createImageBitmap==='function'){
      try{
        const bitmap=await createImageBitmap(blob);
        return {source:bitmap,width:bitmap.width,height:bitmap.height,release:()=>bitmap.close()};
      }catch(error){if(signal.aborted)throw error;}
    }
    // Safari versions without createImageBitmap can decode a bounded <img> cache.
    const url=URL.createObjectURL(blob),image=new Image();
    const abort=()=>{image.src='';};
    signal.addEventListener('abort',abort,{once:true});
    try{
      image.src=url;await image.decode();
      return {source:image,width:image.naturalWidth,height:image.naturalHeight,release:()=>{image.src='';}};
    }finally{URL.revokeObjectURL(url);signal.removeEventListener('abort',abort);}
  }
  async function load(index:number){
    const controller=new AbortController();
    pending.set(index,controller);diagnostics();
    let timedOut=false;
    const timeout=window.setTimeout(()=>{timedOut=true;controller.abort();},6000);
    let frame:Frame|undefined;
    try{
      const response=await fetch(publicAsset(`images/routine-sequence/frame-${String(index+1).padStart(3,'0')}.webp`),{signal:controller.signal});
      if(!response.ok)throw new Error(`Frame ${index}: HTTP ${response.status}`);
      const blob=await response.blob();
      if(disposed||!enabled||!neighbours().includes(index))return;
      frame=await decode(blob,controller.signal);
      if(disposed||!enabled||controller.signal.aborted||!neighbours().includes(index)){frame.release();return;}
      cache.set(index,frame);evict();if(index===target)schedule();
    }catch{
      if(!disposed&&enabled&&(!controller.signal.aborted||timedOut)){
        attempts.set(index,(attempts.get(index)||0)+1);
        if(index===target){
          if((attempts.get(index)||0)>=2)onError();
          else {clearTimeout(retry);retry=window.setTimeout(()=>{retry=0;pump();},500);}
        }
      }
    }finally{
      clearTimeout(timeout);pending.delete(index);diagnostics();pump();
    }
  }
  function pump(){
    if(disposed||!enabled)return;
    for(const index of neighbours()){
      if(pending.size>=CONCURRENCY)break;
      if(cache.has(index)||pending.has(index)||(attempts.get(index)||0)>=(index===target?2:1))continue;
      if(index===target&&retry)continue;
      void load(index);
    }
  }
  function suspend(){
    enabled=false;clearTimeout(retry);retry=0;
    for(const controller of pending.values())controller.abort();
    for(const frame of cache.values())frame.release();
    cache.clear();diagnostics();
  }
  return {
    seek(progress:number){
      const next=Math.round(Math.max(0,Math.min(1,progress))*(manifest.frameCount-1));
      if(next===target)return;
      direction=next>target?1:-1;target=next;clearTimeout(retry);retry=0;
      // Coalesce scroll updates. Let the two in-flight requests finish instead
      // of repeatedly cancelling them during a fast swipe.
      diagnostics();schedule();
    },
    activate(){enabled=true;schedule();pump();},
    suspend,
    resize(){
      if(disposed)return;
      const cssWidth=canvas.clientWidth,cssHeight=canvas.clientHeight;
      const dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2800000/(cssWidth*cssHeight)));
      const width=Math.round(cssWidth*dpr),height=Math.round(cssHeight*dpr);
      const style=getComputedStyle(canvas);
      const nextArtHeight=parseFloat(style.getPropertyValue('--routine-art-height'))||990;
      pixelArtHeight=nextArtHeight*width/cssWidth;
      paperColor=style.getPropertyValue('--color-media-bg').trim();
      if(canvas.width!==width||canvas.height!==height||artHeight!==nextArtHeight){
        onReset();artHeight=nextArtHeight;
        canvas.width=width;canvas.height=height;drawn=-1;delete canvas.dataset.frame;schedule();
      }
    },
    destroy(){disposed=true;cancelAnimationFrame(raf);suspend();canvas.width=1;canvas.height=1;},
  };
}
