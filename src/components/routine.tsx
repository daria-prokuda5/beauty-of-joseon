"use client";

import {useEffect,useRef} from "react";
import {publicAsset} from "@/lib/assets";
import {canvasSequence} from "@/lib/canvas-sequence";
import type {ScrollTrigger as Trigger} from "gsap/ScrollTrigger";

export function Routine(){
  const root=useRef<HTMLElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const pin=useRef<HTMLDivElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const section=root.current!,surface=canvas.current!,pinned=pin.current!;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup=()=>{};
    const update=()=>{
      cleanup();
      section.dataset.sequenceState=preference.matches?'reduced':'loading';
      if(preference.matches){section.classList.remove('scrub-active');cleanup=()=>{};return;}
      let disposed=false,near=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined,trigger:Trigger|undefined;
      let travel=0,lastWidth=innerWidth,lastHeight=innerHeight,settleFrame=0;
      let finishSettling=()=>{};
      const sequence=canvasSequence(surface,()=>{section.dataset.sequenceState='ready';},()=>fallback(),()=>{section.dataset.sequenceState='loading';});
      const measure=()=>{
        const view=Math.min(990,CSS.supports('height','100svh')?viewport.current!.getBoundingClientRect().height:innerHeight);
        travel=view*1.8;
        section.style.setProperty('--routine-view',`${view}px`);
        section.style.setProperty('--routine-travel',`${travel}px`);
        section.style.setProperty('--routine-scale',String(Math.min(view/990,section.clientWidth/393)));
        sequence?.resize();
      };
      const visibility=()=>{if(near&&!document.hidden)sequence?.activate();else sequence?.suspend();};
      const observer=new IntersectionObserver(([entry])=>{near=entry.isIntersecting;visibility();},{rootMargin:'1000px 0px'});
      const resize=()=>{
        // Small height changes are browser chrome, not a new artboard size.
        if(innerWidth===lastWidth&&Math.abs(innerHeight-lastHeight)<lastHeight*.25)return;
        lastWidth=innerWidth;lastHeight=innerHeight;measure();trigger?.refresh();
      };
      const stop=()=>{
        if(disposed)return;
        disposed=true;cancelAnimationFrame(settleFrame);finishSettling();
        observer.disconnect();context?.revert();sequence?.destroy();
        window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);
        surface.removeEventListener('contextlost',fallback);
        section.classList.remove('scrub-active');
        delete section.dataset.pinReady;delete section.dataset.scrollStart;delete section.dataset.scrollEnd;
        for(const key of ['--routine-view','--routine-travel','--routine-scale'])section.style.removeProperty(key);
      };
      function fallback(){if(!disposed){stop();section.dataset.sequenceState='error';}}
      cleanup=stop;
      if(!sequence){fallback();return;}
      // Reserve the finite scroll range before async imports/browser restoration.
      section.classList.add('scrub-active');measure();observer.observe(section);
      window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',visibility);
      surface.addEventListener('contextlost',fallback);
      const settleRestoration=()=>new Promise<void>(resolve=>{
        finishSettling=resolve;
        if((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined)?.type!=='reload'){resolve();return;}
        let last=scrollY,stable=performance.now();
        const started=stable;
        const sample=(now:number)=>{
          // The existing page uses smooth scrolling. Let native restoration
          // finish before GSAP's initial refresh temporarily resets scrollY.
          if(last!==scrollY||document.readyState!=='complete'){last=scrollY;stable=now;}
          if(now-stable>=160||now-started>=2000){resolve();return;}
          settleFrame=requestAnimationFrame(sample);
        };
        settleFrame=requestAnimationFrame(sample);
      });
      void (async()=>{
        await settleRestoration();if(disposed)return;
        const [{gsap},{ScrollTrigger}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger')]);
        if(disposed)return;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ignoreMobileResize:true});
        section.dataset.pinReady='true';
        context=gsap.context(()=>{
          trigger=ScrollTrigger.create({
            id:'routine-sequence',trigger:section,pin:pinned,pinSpacing:false,
            start:'top top',end:()=>`+=${travel}`,scrub:true,anticipatePin:1,
            invalidateOnRefresh:true,onRefreshInit:measure,
            onUpdate:self=>sequence.seek(self.progress),
            onRefresh:self=>{
              section.dataset.scrollStart=String(self.start);section.dataset.scrollEnd=String(self.end);
              sequence.seek(self.progress);
            },
          });
        },section);
      })().catch(()=>{if(!disposed)fallback();});
    };
    update();preference.addEventListener('change',update);
    return()=>{preference.removeEventListener('change',update);cleanup();};
  },[]);
  return <section ref={root} id="routine" className="routine paper routine-scroll scrub-active" data-sequence-state="loading" aria-labelledby="routine-title">
    <noscript><style>{'#routine{height:990px}#routine .routine-pin{height:990px;position:static}#routine .routine-composition{width:min(100%,393px);left:auto;margin-inline:auto;transform:none}'}</style></noscript>
    <div ref={viewport} className="routine-viewport-measure" aria-hidden="true" />
    <div ref={pin} className="routine-pin"><div className="routine-composition">
      <img className="media-slot routine-media routine-poster" src={publicAsset('images/routine-sequence/poster.webp')} alt="Три кроки щоденного догляду" width="640" height="1580" />
      <canvas ref={canvas} className="routine-canvas" aria-hidden="true" />
      <h2 id="routine-title">Як користуватися есенцією</h2>
      <ol className="routine-steps"><li className="routine-step step-one"><p>Очисти шкіру</p></li><li className="routine-step step-two"><p>Нанеси кілька крапель долонями або диском</p></li><li className="routine-step step-three"><p>Заверши догляд кремом.<br />Вранці нанеси SPF.</p></li></ol>
      <img className="routine-line line-one" src={publicAsset('figma/70188.svg')} alt="" width="149.628" height="260.566" /><img className="routine-line line-two" src={publicAsset('figma/12b84.svg')} alt="" width="156.638" height="262.517" />
    </div></div>
  </section>;
}
