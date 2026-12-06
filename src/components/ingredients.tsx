"use client";

import {useEffect,useRef} from 'react';
import {publicAsset} from '@/lib/assets';
import {IngredientsButton} from './landing-controls';

type Ingredient={slot:string;image:string;title:string;text:string};
export function Ingredients({items}:{items:readonly Ingredient[]}){
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const section=root.current!,preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup=()=>{};
    const setup=()=>{
      cleanup();
      if(preference.matches)return;
      let disposed=false,active=0,visible=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined;
      const videos=Array.from(section.querySelectorAll('video'));
      const play=()=>videos.forEach((video,index)=>{
        if(index===active&&visible&&!document.hidden){
          void video.play().then(()=>{if(disposed||index!==active||!visible||document.hidden)video.pause();}).catch(()=>{});
        }else video.pause();
      });
      videos.forEach((video,index)=>{video.muted=true;video.src=publicAsset(`videos/${items[index].slot}.mp4`);});
      const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play();});
      observer.observe(section);
      document.addEventListener('visibilitychange',play);
      cleanup=()=>{
        disposed=true;observer.disconnect();document.removeEventListener('visibilitychange',play);
        context?.revert();section.classList.remove('ingredients-motion');
        videos.forEach(video=>{video.pause();video.removeAttribute('src');video.load();});
      };
      void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
        if(disposed)return;
        gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});
        section.classList.add('ingredients-motion');
        context=gsap.context(()=>{
          const masks=section.querySelectorAll('.ingredient-circle');
          const texts=section.querySelectorAll('.ingredient-copy');
          const fills=section.querySelectorAll('.ingredient-progress span');
          gsap.set(Array.from(masks).slice(1),{clipPath:'circle(0% at 50% 50%)'});
          gsap.set(Array.from(texts).slice(1),{autoAlpha:0,y:12});
          const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
            id:'ingredients-circle',trigger:section,pin:section.querySelector<HTMLElement>('.ingredients-pin'),
            start:()=>`top ${document.querySelector<HTMLElement>('.site-header')?.offsetHeight||0}px`,end:()=>`+=${Math.max(1000,section.querySelector<HTMLElement>('.ingredients-pin')!.offsetHeight*2)}`,
            scrub:true,invalidateOnRefresh:true,anticipatePin:1,refreshPriority:1,
            onUpdate:self=>{
              const next=self.progress<.375?0:self.progress<.70834?1:2;
              if(next!==active){active=next;section.dataset.activeIngredient=String(active);play();}
            },
          }});
          for(let index=0;index<3;index++)timeline.fromTo(fills[index],{scaleX:0},{scaleX:1,duration:1},index);
          for(let index=1;index<3;index++){
            const start=index-.25;
            timeline.to(masks[index],{clipPath:'circle(100% at 50% 50%)',duration:.75},start)
              .to(texts[index-1],{autoAlpha:0,y:-10,duration:.25},start)
              .fromTo(texts[index],{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.3},start+.25);
          }
          section.dataset.activeIngredient='0';
        },section);
        ScrollTrigger.refresh();play();
      }).catch(()=>{if(!disposed)cleanup();});
    };
    setup();preference.addEventListener('change',setup);
    return()=>{preference.removeEventListener('change',setup);cleanup();};
  },[items]);
  return <section ref={root} id="ingredients" className="ingredients ingredients-sequence" aria-labelledby="ingredients-title">
    <div className="ingredients-pin">
      <h2 id="ingredients-title" className="text-center">Склад і дія</h2>
      <div className="ingredients-stage">{items.map((item,index)=><article className="ingredient-panel" key={item.slot}>
        <div className={`ingredient-circle ingredient-circle-${index}`}>
          <video data-video-slot={item.slot} poster={publicAsset(`figma/${item.image}`)} muted playsInline loop preload="none" aria-label={item.title} />
        </div>
        <div className="ingredient-copy"><h3>{item.title}</h3><p>{item.text}</p></div>
      </article>)}</div>
      <div className="ingredient-progress" aria-hidden="true">{items.map(item=><i key={item.slot}><span /></i>)}</div>
      <IngredientsButton />
    </div>
  </section>;
}
