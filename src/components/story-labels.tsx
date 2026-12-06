"use client";

import {useEffect,useRef} from 'react';
import {publicAsset} from '@/lib/assets';

export function StoryLabels(){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let disposed=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const setup=async()=>{
      context?.revert();context=undefined;
      if(preference.matches)return;
      try{
        const [{gsap},{ScrollTrigger}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger')]);
        if(disposed||preference.matches||context)return;
        gsap.registerPlugin(ScrollTrigger);
        context=gsap.context(()=>{
          root.current!.querySelectorAll<HTMLElement>('.story-label').forEach((label,index)=>{
            const half=label.offsetWidth/2;
            gsap.timeline({scrollTrigger:{trigger:label,start:'top 90%',once:true},defaults:{duration:.7,ease:'power2.out'},delay:index*.1})
              .fromTo(label.querySelector('.label-left'),{x:half-4},{x:0},0)
              .fromTo(label.querySelector('.label-right'),{x:-half+4},{x:0},0)
              .fromTo(label.querySelector('span'),{opacity:0,y:6,clipPath:'inset(0 48% 0 48%)'},{opacity:1,y:0,clipPath:'inset(0 0% 0 0%)'},.08);
          });
        },root);
      }catch{context?.revert();context=undefined;}
    };
    void setup();preference.addEventListener('change',setup);
    return()=>{disposed=true;preference.removeEventListener('change',setup);context?.revert();};
  },[]);
  return <div ref={root} className="story-labels">{[['old-root','Старий корінь'],['new-formula','Нова формула']].map(([name,text])=><p key={name} className={`story-label ${name}`}>
    <img className="label-left" src={publicAsset('figma/46c8d.svg')} alt="" width="24" height="42" />
    <span>{text}</span>
    <img className="label-right" src={publicAsset('figma/599bb.svg')} alt="" width="23.1534" height="41.6283" />
  </p>)}</div>;
}
