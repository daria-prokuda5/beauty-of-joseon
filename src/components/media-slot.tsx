"use client";

import { useEffect, useRef, useState } from "react";
import { publicAsset } from "@/lib/assets";

type MediaSlotProps = {
  poster: string;
  label: string;
  slot: "hero" | "ginseng" | "niacinamide" | "adenosine" | "texture";
  className?: string;
  src: string;
};

export function MediaSlot({ poster, label, slot, className = "", src }: MediaSlotProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Keep the server render and the first client render on the poster. This also
  // prevents even a brief autoplay before the motion preference is available.
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setMotionAllowed(!preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!motionAllowed) {
      video.pause();
      // With src removed, load() restores the poster, including when the OS
      // preference changes while a video is already playing.
      video.load();
      return;
    }

    video.muted = true;
    const play = () => { void video.play().catch(() => { /* Keep the poster if autoplay is blocked. */ }); };
    if (slot === "hero") {
      play();
      // Hero is independent of scroll visibility. Never seek or reload it here.
      return () => video.pause();
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0) play();
      else video.pause();
    }, { threshold: 0 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [motionAllowed, slot]);

  return <video ref={videoRef} className={`media-slot ${className}`} poster={poster} aria-label={label}
    src={motionAllowed ? publicAsset(src) : undefined}
    data-video-slot={slot} preload="none" autoPlay={motionAllowed && slot === "hero"}
    playsInline muted loop controls={false} disablePictureInPicture disableRemotePlayback />;
}
