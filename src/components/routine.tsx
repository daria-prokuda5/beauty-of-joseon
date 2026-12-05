"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";

export function Routine(){
  const root=useRef<HTMLElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const [active,setActive]=useState(false);
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setActive(!preference.matches);
    update();preference.addEventListener('change',update);
    return()=>preference.removeEventListener('change',update);
  },[]);
  useEffect(()=>{
    const section=root.current!,media=video.current!;
    if(!active){media.pause();media.load();return;}
    let frame=0,travel=0,view=0,requested=-1;
    const render=()=>{
      frame=0;
      const progress=Math.max(0,Math.min(1,-section.getBoundingClientRect().top/travel));
      const duration=media.duration;
      if(Number.isFinite(duration)&&!media.seeking){
        const time=progress===0?.001:progress*Math.max(0,duration-.04);
        // Coalesce seeks and remember the requested time: some decoders round
        // currentTime, which must not create an endless seek/rAF loop at rest.
        if(Math.abs(requested-time)>1/60){requested=time;media.currentTime=time;}
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(render);};
    const measure=()=>{
      view=Math.min(990,document.documentElement.clientHeight);
      travel=Math.max(1600,view*2.5);
      section.style.setProperty('--routine-view',`${view}px`);
      section.style.setProperty('--routine-travel',`${travel}px`);
      section.style.setProperty('--routine-scale',String(view/990));
      schedule();
    };
    measure();media.pause();
    window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',measure);
    media.addEventListener('loadedmetadata',schedule);media.addEventListener('seeked',schedule);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',measure);media.removeEventListener('loadedmetadata',schedule);media.removeEventListener('seeked',schedule);};
  },[active]);
  return <section ref={root} id="routine" className={`routine paper routine-scroll${active?' scrub-active':''}`} aria-labelledby="routine-title">
    <div className="routine-pin"><div className="routine-composition">
      <div className="routine-video-crop"><video ref={video} className="media-slot routine-media" aria-label="Три кроки щоденного догляду" data-video-slot="routine" src={active?publicAsset('videos/routine-scrub.mp4'):undefined} poster={publicAsset('videos/posters/routine.png')} muted playsInline preload={active?'auto':'none'} controls={false} loop={false} disablePictureInPicture disableRemotePlayback /></div>
      <h2 id="routine-title">Як користуватися есенцією</h2>
      <ol className="routine-steps"><li className="routine-step step-one"><p>Очисти шкіру</p></li><li className="routine-step step-two"><p>Нанеси кілька крапель долонями або диском</p></li><li className="routine-step step-three"><p>Заверши догляд кремом.<br />Вранці нанеси SPF.</p></li></ol>
      <img className="routine-line line-one" src={publicAsset('figma/70188.svg')} alt="" width="149.628" height="260.566" /><img className="routine-line line-two" src={publicAsset('figma/12b84.svg')} alt="" width="156.638" height="262.517" />
    </div></div>
  </section>;
}
