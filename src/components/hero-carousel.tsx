"use client";

import {useEffect,useRef,useState} from 'react';
import {publicAsset} from '@/lib/assets';
import {ControlIcon} from './control-icon';

const photos=[
  ['firstphoto.png','Есенція Ginseng Essence Water на золотистій текстурі'],
  ['secondphoto.png','Флакон есенції серед коренів женьшеню'],
  ['thirdphoto.png','Есенція з женьшенем та відображенням флакона'],
] as const;
const duration=5000;

export function HeroCarousel(){
  const [enabled,setEnabled]=useState(false),[reduced,setReduced]=useState(true);
  const [slide,setSlide]=useState({index:0,revision:0}),[ready,setReady]=useState(false);
  const [paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[hidden,setHidden]=useState(false);
  const [announcement,setAnnouncement]=useState('');
  const loaded=useRef(new Set<number>()),fills=useRef<(HTMLSpanElement|null)[]>([]),animation=useRef<Animation|null>(null);
  const running=enabled&&ready&&!reduced&&!paused&&!hovered&&!focused&&!hidden;
  useEffect(()=>{
    const desktop=matchMedia('(min-width:1024px)'),motion=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>{setEnabled(desktop.matches);setReduced(motion.matches);if(!desktop.matches){setHovered(false);setFocused(false);loaded.current.clear();setReady(false);}};
    const visibility=()=>setHidden(document.hidden);
    update();visibility();desktop.addEventListener('change',update);motion.addEventListener('change',update);document.addEventListener('visibilitychange',visibility);
    return()=>{desktop.removeEventListener('change',update);motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  // One native transform animation keeps the progress and timer on the same
  // playhead. Pausing/resuming never schedules React updates on every frame.
  useEffect(()=>{
    if(!enabled||!ready||reduced)return;
    const fill=fills.current[slide.index];if(!fill)return;
    const progress=fill.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'forwards',easing:'linear'});
    progress.pause();progress.currentTime=0;animation.current=progress;
    return()=>{progress.cancel();if(animation.current===progress)animation.current=null;};
  },[enabled,ready,reduced,slide.index,slide.revision]);
  useEffect(()=>{
    const progress=animation.current;
    if(!running||!progress)return;
    const remaining=Math.max(0,duration-Number(progress.currentTime||0));progress.play();
    const timer=setTimeout(()=>setSlide(old=>({index:(old.index+1)%photos.length,revision:old.revision+1})),remaining);
    return()=>{clearTimeout(timer);if(progress.playState!=='idle')progress.pause();};
  },[running,slide.revision]);
  function select(index:number){
    const next=(index+photos.length)%photos.length;
    if(!loaded.current.has(next))return;
    setSlide(old=>({index:next,revision:old.revision+1}));setAnnouncement(`Фото ${next+1} із ${photos.length}`);
  }
  if(!enabled)return null;
  return <div className="hero-photo-carousel" role="region" aria-roledescription="карусель" aria-label="Фотографії Ginseng Essence Water" tabIndex={0}
    data-slide={slide.index} data-running={running} data-ready={ready} data-reduced={reduced}
    onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
    onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}}
    onKeyDown={event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();select(event.key==='Home'?0:event.key==='End'?2:slide.index+(event.key==='ArrowRight'?1:-1));
    }}>
    {photos.map(([file,alt],index)=><img key={file} className={`hero-photo hero-photo-${index}`} src={publicAsset(`images/${file}`)} alt={alt}
      width={1182} height={1330} loading="eager" decoding="async" fetchPriority={index===0?'high':'auto'} aria-hidden={slide.index!==index} data-active={slide.index===index}
      onLoad={event=>{const img=event.currentTarget;void img.decode().catch(()=>{}).then(()=>{if(!img.isConnected)return;loaded.current.add(index);if(loaded.current.size===photos.length)setReady(true);});}} />)}
    <button className="hero-photo-arrow hero-photo-previous" type="button" aria-label="Попереднє фото" onClick={()=>select(slide.index-1)}><ControlIcon name="back" /></button>
    <button className="hero-photo-arrow hero-photo-next" type="button" aria-label="Наступне фото" onClick={()=>select(slide.index+1)}><ControlIcon name="back" /></button>
    <nav className="hero-photo-progress" aria-label="Вибір фото">{photos.map(([file],index)=><button type="button" key={file} aria-label={`Фото ${index+1} із ${photos.length}`} aria-current={slide.index===index?'true':undefined} onClick={()=>select(index)}><i aria-hidden="true"><span ref={el=>{fills.current[index]=el;}} /></i></button>)}</nav>
    <button className="hero-photo-play" type="button" disabled={reduced} aria-pressed={!paused&&!reduced}
      aria-label={reduced?'Автопоказ вимкнено: зменшення руху':paused?'Увімкнути автопоказ':'Призупинити автопоказ'} onClick={()=>setPaused(value=>!value)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{paused||reduced?<path d="m8 5 11 7-11 7Z" />:<path d="M8 5v14M16 5v14" />}</svg>
    </button>
    <span className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</span>
  </div>;
}
