"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";
import {MediaSlot} from "./media-slot";
import {useShop} from "./shop-provider";
import {PRICE,money} from '@/lib/shop';

export function Hero(){
  const {buyNow}=useShop();
  const [visible,setVisible]=useState(false);
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const video=root.current!.querySelector('video')!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let fallback:ReturnType<typeof setTimeout>;
    const show=()=>{setVisible(true);clearTimeout(fallback);};
    const failed=()=>{show();root.current?.dispatchEvent(new Event('hero-fallback'));};
    const preference=()=>{if(motion.matches)show();};
    const progress=()=>{if(video.currentTime>=3.5)show();};
    const playing=()=>{clearTimeout(fallback);progress();};
    const waiting=()=>{clearTimeout(fallback);fallback=setTimeout(failed,2000);};
    // Failed/blocked autoplay must never leave the purchase action inaccessible.
    fallback=setTimeout(failed,2500);
    preference();motion.addEventListener('change',preference);
    video.addEventListener('playing',playing);video.addEventListener('timeupdate',progress);
    video.addEventListener('error',failed);video.addEventListener('ended',show);video.addEventListener('waiting',waiting);
    video.addEventListener('media-playback-failed',failed);
    return()=>{clearTimeout(fallback);motion.removeEventListener('change',preference);video.removeEventListener('playing',playing);video.removeEventListener('timeupdate',progress);video.removeEventListener('error',failed);video.removeEventListener('ended',show);video.removeEventListener('waiting',waiting);video.removeEventListener('media-playback-failed',failed);};
  },[]);
  useEffect(()=>{
    const visual=root.current!.querySelector<HTMLElement>('.hero-visual')!,desktop=matchMedia('(min-width:1024px)');
    let observer:ResizeObserver|undefined;
    const setup=()=>{
      observer?.disconnect();visual.style.removeProperty('--hero-video-x');
      if(!desktop.matches)return;
      const frame=()=>{
        const {width,height}=visual.getBoundingClientRect(),scale=Math.max(width/1782,height/1002),overflow=1782*scale-width;
        // Crop empty landscape background, keeping the bottle centered where
        // possible. No scaling/position animation or video frame replacement.
        const x=overflow>0?Math.max(0,Math.min(100,(1782*.7*scale-width/2)/overflow*100)):50;
        visual.style.setProperty('--hero-video-x',`${x}%`);
      };
      frame();observer=new ResizeObserver(frame);observer.observe(visual);
    };
    setup();desktop.addEventListener('change',setup);
    return()=>{observer?.disconnect();desktop.removeEventListener('change',setup);visual.style.removeProperty('--hero-video-x');};
  },[]);
  return <section ref={root} className="hero relative" data-hero-visible={visible} aria-labelledby="hero-title">
    <div className="hero-visual"><MediaSlot slot="hero" playOnce src="videos/Adobe Express 2026-12-07 00.20.10.mp4" poster={publicAsset("videos/posters/hero-mobile.webp")} desktopSrc="videos/Adobe Express 2026-12-07 00.57.43.mp4" desktopPoster={publicAsset("videos/posters/hero-desktop.png")} label="Есенція Beauty of Joseon з женьшенем" className="hero-media" /></div>
    <div className="hero-editorial"><div className="hero-copy page-inset hero-reveal"><h1 id="hero-title"><span className="mobile-hero-heading">Женьшень для шкіри</span><span className="desktop-hero-heading"><span className="hero-line"><span>Женьшень </span></span><span className="hero-line"><span>для шкіри</span></span></span></h1><p className="hero-description hero-stagger">Легка есенція для щоденного<br />зволоження.</p><p className="product-identity hero-stagger">Ginseng Essence Water · 150 мл</p><div className="desktop-hero-details"><p className="hero-benefit hero-stagger">Для щоденного догляду · без липкості</p><p className="hero-price hero-stagger">{money(PRICE)}</p></div></div>
    <div className="hero-actions"><button type="button" className="cta hero-cta hero-reveal hero-stagger" onClick={buyNow}>Купити</button><a className="hero-ingredients hero-reveal hero-stagger" href="#ingredients" onClick={event=>{event.preventDefault();history.pushState(null,'','#ingredients');document.getElementById('ingredients')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>Склад</a></div></div>
  </section>;
}
