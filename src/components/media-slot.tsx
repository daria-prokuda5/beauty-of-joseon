"use client";

import { useEffect, useRef, useState } from "react";
import { publicAsset } from "@/lib/assets";

type MediaSlotProps = {
  poster: string;
  label: string;
  slot: "hero" | "history" | "routine" | "ginseng" | "niacinamide" | "adenosine" | "texture";
  className?: string;
  src: string;
  playOnce?: boolean;
};

export function MediaSlot({ poster, label, slot, className = "", src, playOnce = false }: MediaSlotProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const started = useRef(false);
  const finished = useRef(false);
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
  }, [motionAllowed, slot, playOnce]);

  return <video ref={videoRef} className={`media-slot ${className}`} poster={poster} aria-label={label}
    src={motionAllowed ? publicAsset(src) : undefined}
    data-video-slot={slot} preload={slot === "hero" && motionAllowed ? "auto" : "none"}
    autoPlay={motionAllowed && slot === "hero" && !finished.current}
    onEnded={playOnce ? () => { finished.current = true; } : undefined}
    playsInline muted loop={!playOnce} controls={false} disablePictureInPicture disableRemotePlayback />;
}
