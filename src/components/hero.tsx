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
    const progress=()=>{if(video.currentTime>=(matchMedia('(min-width:1024px)').matches?3:3.5))show();};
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
    const section=root.current!,visual=section.querySelector<HTMLElement>('.hero-visual')!,video=visual.querySelector('video')!;
    const media=gsap.matchMedia();
    media.add('(min-width:1024px)',()=>{
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      const lines=section.querySelectorAll('.hero-line>span'),details=section.querySelectorAll('.hero-stagger');
      const timeline=gsap.timeline({paused:true,defaults:{duration:1.5,ease:'power3.inOut'},onComplete:()=>{section.dataset.heroPhase='final';visual.style.willChange='auto';video.style.willChange='auto';}});
      let complete=false,started=false,resizeFrame=0;
      const compose=(instant=false)=>{
        const w=section.clientWidth,h=section.clientHeight,style=getComputedStyle(section),d=Math.min(w*.48,innerHeight*.76,680),g=parseFloat(style.paddingRight);
        const cx=w-g-d/2,cy=h/2,aspect=1782/1002,coverH=Math.max(h,w/aspect),coverW=coverH*aspect;
        const finalScale=d/coverH;
        timeline.clear();
        // Keep native proportions and the same decoded video throughout. Only
        // transforms and the circular clip animate; no video seek or poster swap.
        gsap.set(video,{width:coverW,height:coverH,x:(w-coverW)/2,y:h-coverH,scale:1,transformOrigin:'0 0'});
        gsap.set(visual,{clipPath:`circle(${Math.hypot(w,h)/2}px at ${w/2}px ${h/2}px)`});
        gsap.set(lines,{yPercent:105});gsap.set(details,{autoAlpha:0,y:10});
        timeline.to(visual,{clipPath:`circle(${d/2}px at ${cx}px ${cy}px)`},0)
          .to(video,{x:cx-d*aspect*.63,y:cy-d*.5,scale:finalScale},0)
          .to(lines,{yPercent:0,duration:.8,stagger:.12,ease:'power2.out'},.1)
          .to(details,{autoAlpha:1,y:0,duration:.6,stagger:.08,ease:'power2.out'},.35);
        if(instant){timeline.progress(1).pause();section.dataset.heroPhase='final';}
      };
      const finish=()=>{complete=true;compose(true);setVisible(true);};
      const progress=()=>{if(!started&&!complete&&video.currentTime>=3){started=true;section.dataset.heroPhase='transition';visual.style.willChange='clip-path';video.style.willChange='transform';timeline.play(0);}};
      const resize=()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{compose(complete||started||video.ended);if(started)complete=true;});};
      const preference=()=>{if(reduced.matches)finish();};
      compose(reduced.matches||video.ended||!!video.error);if(reduced.matches||video.ended||video.error){complete=true;setVisible(true);}else progress();
      video.addEventListener('timeupdate',progress);section.addEventListener('hero-fallback',finish);reduced.addEventListener('change',preference);window.addEventListener('resize',resize);
      return()=>{timeline.kill();cancelAnimationFrame(resizeFrame);video.removeEventListener('timeupdate',progress);section.removeEventListener('hero-fallback',finish);reduced.removeEventListener('change',preference);window.removeEventListener('resize',resize);delete section.dataset.heroPhase;};
    },section);
    return()=>media.revert();
  },[]);
  return <section ref={root} className="hero relative" data-hero-visible={visible} aria-labelledby="hero-title">
    <div className="hero-visual"><MediaSlot slot="hero" playOnce src="videos/Adobe Express 2026-12-07 00.20.10.mp4" poster={publicAsset("videos/posters/hero-mobile.webp")} desktopSrc="videos/Adobe Express 2026-12-07 00.57.43.mp4" desktopPoster={publicAsset("videos/posters/hero-desktop.webp")} label="Есенція Beauty of Joseon з женьшенем" className="hero-media" /></div>
    <div className="hero-copy page-inset hero-reveal"><h1 id="hero-title"><span className="hero-line"><span>Женьшень </span></span><span className="hero-line"><span>для шкіри</span></span></h1><p className="hero-description hero-stagger">Легка есенція для щоденного<br />зволоження.</p><p className="product-identity hero-stagger">Ginseng Essence Water · 150 мл</p><div className="desktop-hero-details"><p className="hero-benefit hero-stagger">Для щоденного догляду · без липкості</p><p className="hero-price hero-stagger">{money(PRICE)}</p></div></div>
    <div className="hero-actions"><button type="button" className="cta hero-cta hero-reveal hero-stagger" onClick={buyNow}>Купити</button><a className="hero-ingredients hero-reveal hero-stagger" href="#ingredients" onClick={event=>{event.preventDefault();history.pushState(null,'','#ingredients');document.getElementById('ingredients')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>Склад</a></div>
  </section>;
}
