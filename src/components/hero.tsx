"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";
import {MediaSlot} from "./media-slot";
import {useShop} from "./shop-provider";
import {gsap} from 'gsap';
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
    const section=root.current!,video=section.querySelector('video')!;
    const media=gsap.matchMedia();
    media.add('(min-width:1024px)',()=>{
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      const lines=section.querySelectorAll('.hero-line>span'),details=section.querySelectorAll('.hero-stagger');
      // Animate text only. The original video is never transformed or replaced.
      const timeline=gsap.timeline({paused:true,onComplete:()=>{section.dataset.heroPhase='final';}})
        .fromTo(lines,{yPercent:105},{yPercent:0,duration:.8,stagger:.12,ease:'power2.out'},0)
        .fromTo(details,{autoAlpha:0,y:10},{autoAlpha:1,y:0,duration:.6,stagger:.08,ease:'power2.out'},.25);
      let complete=false,started=false;
      const finish=()=>{complete=true;timeline.progress(1).pause();section.dataset.heroPhase='final';setVisible(true);};
      const progress=()=>{if(!started&&!complete&&video.currentTime>=3.5){started=true;section.dataset.heroPhase='transition';timeline.play(0);}};
      const preference=()=>{if(reduced.matches)finish();};
      if(reduced.matches||video.ended||video.error)finish();else progress();
      video.addEventListener('timeupdate',progress);section.addEventListener('hero-fallback',finish);reduced.addEventListener('change',preference);
      // Clear the desktop fromTo start styles too, including a mid-reveal resize.
      return()=>{video.removeEventListener('timeupdate',progress);section.removeEventListener('hero-fallback',finish);reduced.removeEventListener('change',preference);gsap.set([...lines,...details],{clearProps:'transform,translate,rotate,scale,opacity,visibility'});delete section.dataset.heroPhase;};
    },section);
    return()=>media.revert();
  },[]);
  return <section ref={root} className="hero relative" data-hero-visible={visible} aria-labelledby="hero-title">
    <div className="hero-visual"><MediaSlot slot="hero" playOnce src="videos/Adobe Express 2026-12-07 00.20.10.mp4" poster={publicAsset("videos/posters/hero-mobile.webp")} desktopSrc="videos/Adobe Express 2026-12-07 00.57.43.mp4" desktopPoster={publicAsset("videos/posters/hero-desktop.png")} label="Есенція Beauty of Joseon з женьшенем" className="hero-media" /></div>
    <div className="hero-copy page-inset hero-reveal"><h1 id="hero-title"><span className="mobile-hero-heading">Женьшень для шкіри</span><span className="desktop-hero-heading"><span className="hero-line"><span>Женьшень </span></span><span className="hero-line"><span>для шкіри</span></span></span></h1><p className="hero-description hero-stagger">Легка есенція для щоденного<br />зволоження.</p><p className="product-identity hero-stagger">Ginseng Essence Water · 150 мл</p><div className="desktop-hero-details"><p className="hero-benefit hero-stagger">Для щоденного догляду · без липкості</p><p className="hero-price hero-stagger">{money(PRICE)}</p></div></div>
    <div className="hero-actions"><button type="button" className="cta hero-cta hero-reveal hero-stagger" onClick={buyNow}>Купити</button><a className="hero-ingredients hero-reveal hero-stagger" href="#ingredients" onClick={event=>{event.preventDefault();history.pushState(null,'','#ingredients');document.getElementById('ingredients')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>Склад</a></div>
  </section>;
}
