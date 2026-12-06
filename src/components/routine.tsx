"use client";

import {useEffect,useRef} from "react";
import {publicAsset} from "@/lib/assets";

export function Routine(){
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const section=root.current!;
    let disposed=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const desktop=matchMedia('(min-width:1024px)');
    const setup=async()=>{
      context?.revert();context=undefined;delete section.dataset.motion;
      if(preference.matches)return;
      try{
        const [{gsap},{ScrollTrigger}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger')]);
        if(disposed||preference.matches||context)return;
        gsap.registerPlugin(ScrollTrigger);
        context=gsap.context(()=>{
          const art=section.querySelectorAll('.routine-illustration');
          const captions=section.querySelectorAll('.routine-step p');
          const lines=section.querySelectorAll<SVGPathElement>(desktop.matches?'.routine-line-desktop path':'.routine-line-mobile path');
          const mask=CSS.supports('mask-image','linear-gradient(black,transparent)')||CSS.supports('-webkit-mask-image','linear-gradient(black,transparent)');
          const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
            id:'routine-illustrations',trigger:section,start:'top 85%',end:'bottom 75%',scrub:true,
          }});
          section.dataset.motion='ready';
          [0,.36,.72].forEach((at,index)=>{
            if(mask)timeline.fromTo(art[index],{'--pigment-position':'0%'},{'--pigment-position':'100%',duration:.28},at);
            timeline.fromTo(art[index],{opacity:0},{opacity:1,duration:.24},at);
            timeline.fromTo(captions[index],{opacity:0,y:7},{opacity:1,y:0,duration:.21},at+.04);
          });
          lines.forEach((line,index)=>{
            const length=line.getTotalLength();
            timeline.fromTo(line,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,duration:.29},index===0?.16:.52);
          });
        },section);
      }catch{context?.revert();context=undefined;delete section.dataset.motion;}
    };
    void setup();preference.addEventListener('change',setup);desktop.addEventListener('change',setup);
    return()=>{disposed=true;preference.removeEventListener('change',setup);desktop.removeEventListener('change',setup);context?.revert();delete section.dataset.motion;};
  },[]);
  return <section ref={root} id="routine" className="routine paper routine-static" aria-labelledby="routine-title">
    <div className="routine-composition">
      <h2 id="routine-title">Як користуватися есенцією</h2>
      <ol className="routine-steps">
        <li className="routine-step step-one"><img className="routine-illustration" src={publicAsset('images/routine-illustrations/cleanse.webp')} alt="Очищення шкіри обличчя" width="272" height="210" loading="lazy" decoding="async" /><p>Очисти шкіру</p></li>
        <li className="routine-step step-two"><img className="routine-illustration" src={publicAsset('images/routine-illustrations/apply.webp')} alt="Нанесення есенції на долоню" width="242" height="162" loading="lazy" decoding="async" /><p>Нанеси кілька крапель долонями або диском</p></li>
        <li className="routine-step step-three"><img className="routine-illustration" src={publicAsset('images/routine-illustrations/finish.webp')} alt="Завершення щоденного догляду" width="228" height="189" loading="lazy" decoding="async" /><p>Заверши догляд кремом.<br />Вранці нанеси SPF.</p></li>
      </ol>
      <svg className="routine-line routine-line-mobile line-one" width="149.628" height="260.566" viewBox="0 0 149.628 260.566" fill="none" aria-hidden="true"><path d="M3.96758 .0823524C-6.93929 65.3987 -.428721 220.228 149.5 260.082" /></svg>
      <svg className="routine-line routine-line-mobile line-two" width="156.638" height="262.517" viewBox="0 0 156.638 262.517" fill="none" aria-hidden="true"><path d="M155.212 .0366272C163.851 117.639 112.022 229.882 .138106 262.037" /></svg>
      <svg className="routine-line routine-line-desktop desktop-line-one" width="144" height="72" viewBox="0 0 144 72" fill="none" aria-hidden="true"><path d="M1 16C40 65 104 65 143 16" /></svg>
      <svg className="routine-line routine-line-desktop desktop-line-two" width="144" height="72" viewBox="0 0 144 72" fill="none" aria-hidden="true"><path d="M1 56C40 7 104 7 143 56" /></svg>
    </div>
  </section>;
}
