"use client";

import {useEffect,useRef} from 'react';
import {publicAsset} from '@/lib/assets';
import {IngredientsButton} from './landing-controls';

type Ingredient={slot:string;image:string;title:string;text:string};
export function Ingredients({items}:{items:readonly Ingredient[]}){
  const root=useRef<HTMLElement>(null);
  const navigate=useRef<((index:number)=>void)|null>(null);
  useEffect(()=>{
    const section=root.current!,preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup=()=>{};
    const setup=()=>{
      cleanup();
      const buttons=Array.from(section.querySelectorAll<HTMLButtonElement>('.ingredient-progress button'));
      const mark=(index:number)=>{if(section.dataset.activeIngredient===String(index)&&buttons[index]?.getAttribute('aria-current')==='step')return;section.dataset.activeIngredient=String(index);buttons.forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});};
      if(preference.matches){
        const panels=Array.from(section.querySelectorAll<HTMLElement>('.ingredient-panel'));
        navigate.current=index=>panels[index].scrollIntoView({behavior:'instant',block:'center'});
        const ratios=new Map<Element,number>();
        const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>ratios.set(entry.target,entry.intersectionRatio));const best=[...ratios].sort((a,b)=>b[1]-a[1])[0];if(best?.[1])mark(panels.indexOf(best[0] as HTMLElement));},{threshold:[0,.25,.5,.75,1]});
        panels.forEach(panel=>observer.observe(panel));mark(0);
        cleanup=()=>{observer.disconnect();navigate.current=null;};return;
      }
      let disposed=false,active=0,visible=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined;
      let destination:number|undefined;
      let navigationIndex:number|undefined,resumeFrame=0,removeRefresh=()=>{};
      const cancelNavigation=(event?:Event)=>{
        if(event instanceof KeyboardEvent&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))return;
        if(destination!==undefined){destination=undefined;navigationIndex=undefined;cancelAnimationFrame(resumeFrame);window.scrollTo({top:scrollY,behavior:'instant'});}
      };
      window.addEventListener('wheel',cancelNavigation,{passive:true});
      window.addEventListener('touchstart',cancelNavigation,{passive:true});
      window.addEventListener('keydown',cancelNavigation);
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
        window.removeEventListener('wheel',cancelNavigation);window.removeEventListener('touchstart',cancelNavigation);window.removeEventListener('keydown',cancelNavigation);removeRefresh();cancelAnimationFrame(resumeFrame);cancelNavigation();
        context?.revert();section.classList.remove('ingredients-motion');
        navigate.current=null;
        videos.forEach(video=>{video.pause();video.removeAttribute('src');video.load();});
      };
      void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
        if(disposed)return;
        gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});
        section.classList.add('ingredients-motion');
        context=gsap.context(()=>{
          const masks=section.querySelectorAll('.ingredient-circle');
          const texts=section.querySelectorAll('.ingredient-copy');
          const fills=section.querySelectorAll('.ingredient-fill');
          gsap.set(Array.from(masks).slice(1),{clipPath:'circle(0% at 50% 50%)'});
          gsap.set(Array.from(texts).slice(1),{autoAlpha:0,y:12});
          const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
            id:'ingredients-circle',trigger:section,pin:section.querySelector<HTMLElement>('.ingredients-pin'),
            start:()=>`top ${document.querySelector<HTMLElement>('.site-header')?.offsetHeight||0}px`,end:()=>{const height=section.querySelector<HTMLElement>('.ingredients-pin')!.offsetHeight;return `+=${matchMedia('(min-width:1024px)').matches?Math.max(720,height*1.25):Math.max(1000,height*2)}`;},
            scrub:true,invalidateOnRefresh:true,anticipatePin:1,refreshPriority:1,
            onUpdate:self=>{
              if(destination!==undefined&&Math.abs(scrollY-destination)<2){destination=undefined;navigationIndex=undefined;}
              const next=self.progress<.375?0:self.progress<.70834?1:2;
              mark(next);if(next!==active){active=next;play();}
            },
          }});
          for(let index=0;index<3;index++)timeline.fromTo(fills[index],{scaleX:0},{scaleX:1,duration:1},index);
          for(let index=1;index<3;index++){
            const start=index-.25;
            timeline.to(masks[index],{clipPath:'circle(100% at 50% 50%)',duration:.75},start)
              .to(texts[index-1],{autoAlpha:0,y:-10,duration:.25},start)
              .fromTo(texts[index],{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.3},start+.25);
          }
          const trigger=timeline.scrollTrigger!;
          navigate.current=index=>{navigationIndex=index;destination=trigger.start+(trigger.end-trigger.start)*[.12,.52,.9][index];window.scrollTo({top:destination,behavior:'smooth'});};
          // A font/load/viewport refresh restores native scroll and cancels its
          // smooth movement. Resume only a pending tap, after restoration.
          const resume=()=>{if(destination!==undefined){cancelAnimationFrame(resumeFrame);resumeFrame=requestAnimationFrame(()=>{resumeFrame=requestAnimationFrame(()=>{if(!disposed&&destination!==undefined&&navigationIndex!==undefined)navigate.current?.(navigationIndex);});});}};
          ScrollTrigger.addEventListener('refresh',resume);
          removeRefresh=()=>ScrollTrigger.removeEventListener('refresh',resume);
          mark(active);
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
      <div className="ingredients-stage">{items.map((item,index)=><article id={`ingredient-${item.slot}`} className="ingredient-panel" key={item.slot}>
        <div className={`ingredient-circle ingredient-circle-${index}`}>
          <video data-video-slot={item.slot} poster={publicAsset(`figma/${item.image}`)} muted playsInline loop preload="none" aria-label={item.title} />
        </div>
        <div className="ingredient-copy"><h3>{item.title}</h3><p>{item.text}</p></div>
      </article>)}</div>
      <nav className="ingredient-progress" aria-label="Інгредієнти">{items.map((item,index)=><button type="button" key={item.slot} aria-controls={`ingredient-${item.slot}`} aria-current={index===0?'step':undefined} onClick={()=>navigate.current?.(index)}><i aria-hidden="true"><span className="ingredient-fill" /></i><span className="ingredient-label">{['Женьшень','Ніацинамід','Аденозин'][index]}</span></button>)}</nav>
      <IngredientsButton />
    </div>
  </section>;
}
