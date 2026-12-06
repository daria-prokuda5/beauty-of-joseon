"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";
import {MediaSlot} from "./media-slot";
import {useShop} from "./shop-provider";

export function Hero(){
  const {buyNow}=useShop();
  const [visible,setVisible]=useState(false);
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const video=root.current!.querySelector('video')!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let fallback:ReturnType<typeof setTimeout>;
    const show=()=>{setVisible(true);clearTimeout(fallback);};
    const preference=()=>{if(motion.matches)show();};
    const progress=()=>{if(video.currentTime>=3.5)show();};
    const playing=()=>{clearTimeout(fallback);progress();};
    const waiting=()=>{clearTimeout(fallback);fallback=setTimeout(show,2000);};
    // Failed/blocked autoplay must never leave the purchase action inaccessible.
    fallback=setTimeout(show,2500);
    preference();motion.addEventListener('change',preference);
    video.addEventListener('playing',playing);video.addEventListener('timeupdate',progress);
    video.addEventListener('error',show);video.addEventListener('ended',show);video.addEventListener('waiting',waiting);
    video.addEventListener('media-playback-failed',show);
    return()=>{clearTimeout(fallback);motion.removeEventListener('change',preference);video.removeEventListener('playing',playing);video.removeEventListener('timeupdate',progress);video.removeEventListener('error',show);video.removeEventListener('ended',show);video.removeEventListener('waiting',waiting);video.removeEventListener('media-playback-failed',show);};
  },[]);
  return <section ref={root} className="hero relative" data-hero-visible={visible} aria-labelledby="hero-title">
    <MediaSlot slot="hero" playOnce src="videos/kling_20261207_VIDEO_A_smooth_5_1372_0.mp4" poster={publicAsset("videos/posters/hero-mobile.webp")} desktopSrc="videos/kling_20261207_VIDEO_A_smooth_5_1366_0.mp4" desktopPoster={publicAsset("videos/posters/hero-desktop.webp")} label="Есенція Beauty of Joseon з женьшенем" className="hero-media" />
    <div className="hero-copy page-inset hero-reveal"><h1 id="hero-title">Женьшень для шкіри</h1><p className="hero-description">Легка есенція для щоденного<br />зволоження.</p><p className="product-identity">Ginseng Essence Water · 150 мл</p></div>
    <button type="button" className="cta hero-cta hero-reveal" onClick={buyNow}>Купити</button>
  </section>;
}
