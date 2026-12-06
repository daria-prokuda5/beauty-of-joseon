"use client";

import {useEffect,useRef,type CSSProperties} from "react";
import {publicAsset} from "@/lib/assets";
import {canvasSequence} from "@/lib/canvas-sequence";
import manifest from "@/lib/routine-sequence.json";
import type {ScrollTrigger as Trigger} from "gsap/ScrollTrigger";

export function Routine(){
  const root=useRef<HTMLElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const pin=useRef<HTMLDivElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const section=root.current!,surface=canvas.current!,pinned=pin.current!;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const restoreKey='boj-routine-reload';
    const path=location.pathname+location.search+location.hash;
    let restoreProgress:number|undefined;
    try{
      const saved=JSON.parse(sessionStorage.getItem(restoreKey)||'null');
      sessionStorage.removeItem(restoreKey);
      if((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined)?.type==='reload'&&saved?.path===path&&Number.isFinite(saved.progress))restoreProgress=Math.max(0,Math.min(1,saved.progress));
    }catch{/* Native restoration remains available when storage is blocked. */}
    const checkpoint=()=>{
      try{
        const start=Number(section.dataset.scrollStart),end=Number(section.dataset.scrollEnd);
        if(end>start&&scrollY>=start&&scrollY<=end&&!document.querySelector('dialog[open]'))sessionStorage.setItem(restoreKey,JSON.stringify({path:location.pathname+location.search+location.hash,progress:(scrollY-start)/(end-start)}));
        else sessionStorage.removeItem(restoreKey);
      }catch{/* Optional reload checkpoint only. */}
    };
    window.addEventListener('pagehide',checkpoint);
    const clearLayout=()=>{
      for(const key of ['--routine-view','--routine-travel','--routine-scale','--routine-art-height'])section.style.removeProperty(key);
    };
    const staticLayout=()=>{
      const measure=()=>{
        const scale=Math.min(1,section.clientWidth/393);
        section.style.setProperty('--routine-scale',String(scale));
        section.style.setProperty('--routine-art-height',`${990*scale}px`);
      };
      measure();window.addEventListener('resize',measure,{passive:true});
      return()=>{window.removeEventListener('resize',measure);clearLayout();};
    };
    let cleanup=()=>{};
    const update=()=>{
      cleanup();
      section.dataset.sequenceState=preference.matches?'reduced':'loading';
      if(preference.matches){section.classList.remove('scrub-active');cleanup=staticLayout();return;}
      let disposed=false,near=false,context:ReturnType<typeof import('gsap').gsap.context>|undefined,trigger:Trigger|undefined;
      let travel=0,lastWidth=innerWidth,lastHeight=innerHeight,settleFrame=0;
      let finishSettling=()=>{};
      const sequence=canvasSequence(surface,()=>{if(section.dataset.sequenceState!=='ready')section.dataset.sequenceState='ready';},()=>fallback(),()=>{section.dataset.sequenceState='loading';});
      const measure=()=>{
        const available=Math.min(990,CSS.supports('height','100svh')?viewport.current!.getBoundingClientRect().height:innerHeight);
        const scale=Math.min(available/990,section.clientWidth/393);
        const view=990*scale;
        travel=view*1.8;
        section.style.setProperty('--routine-view',`${view}px`);
        section.style.setProperty('--routine-travel',`${travel}px`);
        section.style.setProperty('--routine-scale',String(scale));
        section.style.setProperty('--routine-art-height',`${990*scale}px`);
        sequence?.resize();
      };
      const mediaResize=new ResizeObserver(()=>sequence?.resize());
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
        observer.disconnect();mediaResize.disconnect();context?.revert();sequence?.destroy();
        window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);
        surface.removeEventListener('contextlost',fallback);
        section.classList.remove('scrub-active');
        delete section.dataset.pinReady;delete section.dataset.scrollStart;delete section.dataset.scrollEnd;delete section.dataset.sequencePinned;
        clearLayout();
      };
      function fallback(){if(!disposed){stop();cleanup=staticLayout();section.dataset.sequenceState='error';}}
      cleanup=stop;
      if(!sequence){fallback();return;}
      // Reserve the finite scroll range before async imports/browser restoration.
      section.classList.add('scrub-active');measure();observer.observe(section);mediaResize.observe(surface);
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
            onToggle:self=>{section.dataset.sequencePinned=String(self.isActive);},
            onUpdate:self=>sequence.seek(self.progress),
            onRefresh:self=>{
              section.dataset.sequencePinned=String(self.isActive);
              section.dataset.scrollStart=String(self.start);section.dataset.scrollEnd=String(self.end);
              sequence.seek(self.progress);
            },
          });
        },section);
        if(restoreProgress!==undefined&&trigger){
          const progress=restoreProgress;restoreProgress=undefined;
          window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*progress,behavior:'instant'});
          ScrollTrigger.update();
        }
      })().catch(()=>{if(!disposed)fallback();});
    };
    update();preference.addEventListener('change',update);
    return()=>{window.removeEventListener('pagehide',checkpoint);preference.removeEventListener('change',update);cleanup();};
  },[]);
  return <section ref={root} id="routine" className="routine paper routine-scroll scrub-active" data-sequence-state="loading" aria-labelledby="routine-title">
    <noscript><style>{'#routine{height:990px}#routine .routine-pin{height:990px;position:static}#routine .routine-composition{width:min(100%,393px);left:auto;margin-inline:auto;transform:none}'}</style></noscript>
    <div ref={viewport} className="routine-viewport-measure" aria-hidden="true" />
    <div ref={pin} className="routine-pin">
      <div className="routine-media-plane" style={{'--routine-poster-image':`url("${publicAsset(`${manifest.directory}/poster.webp`)}")`,'--routine-paper-strip-image':`url("${publicAsset(`${manifest.directory}/paper-strip.webp`)}")`} as CSSProperties}>
        <span className="routine-paper-edge paper-left" aria-hidden="true" /><span className="routine-paper-edge paper-right" aria-hidden="true" /><span className="routine-paper-bottom" aria-hidden="true" />
        <img className="routine-poster" src={publicAsset(`${manifest.directory}/poster.webp`)} alt="Три кроки щоденного догляду" width={manifest.width} height={manifest.height} />
        <canvas ref={canvas} className="routine-canvas" aria-hidden="true" />
      </div>
      <div className="routine-composition">
      <h2 id="routine-title">Як користуватися есенцією</h2>
      <ol className="routine-steps"><li className="routine-step step-one"><p>Очисти шкіру</p></li><li className="routine-step step-two"><p>Нанеси кілька крапель долонями або диском</p></li><li className="routine-step step-three"><p>Заверши догляд кремом.<br />Вранці нанеси SPF.</p></li></ol>
      <img className="routine-line line-one" src={publicAsset('figma/70188.svg')} alt="" width="149.628" height="260.566" /><img className="routine-line line-two" src={publicAsset('figma/12b84.svg')} alt="" width="156.638" height="262.517" />
    </div></div>
  </section>;
}
