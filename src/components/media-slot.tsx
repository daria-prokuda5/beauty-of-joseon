import { publicAsset } from "@/lib/assets";

type MediaSlotProps = {
  poster: string;
  label: string;
  slot: "hero" | "ginseng" | "niacinamide" | "adenosine" | "texture";
  className?: string;
  src?: string;
};

// Deliberately no source/autoplay: stage one uses the exact Figma stills.
// Approved video files can be connected through src in the next stage.
export function MediaSlot({ poster, label, slot, className = "", src }: MediaSlotProps) {
  return <video className={`media-slot ${className}`} poster={poster} aria-label={label}
    src={src ? publicAsset(src) : undefined}
    data-video-slot={slot} preload="none" playsInline muted />;
}
