"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { publicAsset } from "@/lib/assets";

type MediaSlotProps = {
  poster: string;
  label: string;
  slot: "hero" | "history" | "routine" | "ginseng" | "niacinamide" | "adenosine" | "texture";
  className?: string;
  src: string;
  playOnce?: boolean;
  desktopSrc?: string;
  desktopPoster?: string;
  mobileOnly?: boolean;
};

export function MediaSlot({ poster, label, slot, className = "", src, playOnce = false, desktopSrc, desktopPoster, mobileOnly = false }: MediaSlotProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const started = useRef(false);
  const finished = useRef(false);
  const previousSrc = useRef(src);
  // Keep the server render and the first client render on the poster. This also
  // prevents even a brief autoplay before the motion preference is available.
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [desktopViewport,setDesktopViewport]=useState<boolean|null>(null);
  const responsive=!!desktopSrc||mobileOnly;
  const sourceReady=mobileOnly?desktopViewport===false:!desktopSrc||desktopViewport!==null;
  const activeSrc=desktopSrc&&desktopViewport?desktopSrc:src;
  const activePoster=mobileOnly?(desktopViewport===false?poster:undefined):desktopSrc?(desktopViewport===null?undefined:desktopViewport?desktopPoster:poster):poster;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const viewport=window.matchMedia('(min-width:1024px)');
    const updatePreference = () => {setMotionAllowed(!preference.matches);setDesktopViewport(responsive?viewport.matches:false);};
    updatePreference();
    preference.addEventListener("change", updatePreference);
    if(responsive)viewport.addEventListener('change',updatePreference);
    return () => {preference.removeEventListener("change", updatePreference);viewport.removeEventListener('change',updatePreference);};
  }, [desktopSrc, responsive]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video||!sourceReady) return;
    if(previousSrc.current!==activeSrc){previousSrc.current=activeSrc;started.current=false;finished.current=false;}
    if (!motionAllowed) {
      video.pause();
      // With src removed, load() restores the poster, including when the OS
      // preference changes while a video is already playing.
      video.load();
      return;
    }

    video.muted = true;
    const play = () => { void video.play().catch(() => {video.dispatchEvent(new Event('media-playback-failed'));}); };
    if (playOnce && finished.current) {
      const showLastFrame = () => { video.currentTime = Math.max(0, video.duration - 0.001); video.pause(); };
      if (video.readyState >= 1) showLastFrame();
      else video.addEventListener("loadedmetadata", showLastFrame, { once: true });
      return () => video.removeEventListener("loadedmetadata", showLastFrame);
    }
    if (slot === "hero") {
      play();
      // Hero is independent of scroll visibility. Never seek or reload it here.
      return () => video.pause();
    }

    if (playOnce) {
      // Observe the section once, then let the clip finish even during scrolling.
      // Returning to the section never reloads, seeks or starts it again.
      if (started.current) { play(); return () => video.pause(); }
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0) {
          started.current = true;
          observer.disconnect();
          play();
        }
      }, { threshold: 0.01 });
      observer.observe(video.closest("section") || video);
      return () => { observer.disconnect(); video.pause(); };
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0) play();
      else video.pause();
    }, { threshold: 0.01 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [motionAllowed, slot, playOnce, activeSrc, sourceReady]);

  const posterStyle=responsive?{'--poster-mobile':`url("${poster}")`,'--poster-desktop':desktopPoster?`url("${desktopPoster}")`:'none'} as CSSProperties:undefined;
  return <video ref={videoRef} className={`media-slot ${className}${responsive?' responsive-video':''}`} poster={activePoster} style={posterStyle} aria-label={label}
    src={motionAllowed&&sourceReady ? publicAsset(activeSrc) : undefined}
    data-video-variant={responsive?(desktopViewport===null?'pending':desktopViewport?(mobileOnly?'disabled':'desktop'):'mobile'):undefined}
    data-video-slot={slot} preload={slot === "hero" && motionAllowed && sourceReady ? "auto" : "none"}
    autoPlay={motionAllowed&&sourceReady && slot === "hero" && !(finished.current&&previousSrc.current===activeSrc)}
    onEnded={playOnce ? () => { finished.current = true; } : undefined}
    playsInline muted loop={!playOnce} controls={false} disablePictureInPicture disableRemotePlayback />;
}
