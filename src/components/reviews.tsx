"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";
import {ControlIcon} from './control-icon';

type Review={name:string;initial:string;stars?:string;rating?:string;text:string};

export function Reviews({reviews}:{reviews:Review[]}){
  const track=useRef<HTMLDivElement>(null);
  const desktopTarget=useRef<number|null>(null);
  const [active,setActive]=useState(0);
  useEffect(()=>{
    const element=track.current!;
    let frame=0;
    const measure=()=>{
      frame=0;
      if(matchMedia('(min-width:1024px)').matches&&desktopTarget.current!==null){setActive(desktopTarget.current);return;}
      const center=element.getBoundingClientRect().left+element.clientWidth/2;
      let nearest=0,distance=Infinity;
      Array.from(element.children).forEach((child,index)=>{
        // Scaling preserves each card's center, including during a swipe.
        const box=child.getBoundingClientRect();
        const next=Math.abs(box.left+box.width/2-center);
        if(next<distance){distance=next;nearest=index;}
      });
      setActive(nearest);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    const manual=()=>{if(matchMedia('(min-width:1024px)').matches){desktopTarget.current=null;schedule();}};
    const resize=new ResizeObserver(schedule);
    resize.observe(element);measure();
    element.addEventListener("scroll",schedule,{passive:true});
    element.addEventListener('wheel',manual,{passive:true});element.addEventListener('touchstart',manual,{passive:true});element.addEventListener('pointerdown',manual,{passive:true});
    return()=>{cancelAnimationFrame(frame);resize.disconnect();element.removeEventListener("scroll",schedule);element.removeEventListener('wheel',manual);element.removeEventListener('touchstart',manual);element.removeEventListener('pointerdown',manual);};
  },[]);

  function move(index:number){
    const element=track.current!;
    const target=Math.max(0,Math.min(reviews.length-1,index));
    const card=element.children[target] as HTMLElement;
    const box=card.getBoundingClientRect(),container=element.getBoundingClientRect();
    if(matchMedia('(min-width:1024px)').matches){
      desktopTarget.current=target;setActive(target);
      const left=box.left+box.width/2-card.offsetWidth/2,right=left+card.offsetWidth;
      const delta=left<container.left?left-container.left:right>container.right?right-container.right:0;
      if(delta)element.scrollTo({left:element.scrollLeft+delta,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    element.scrollTo({left:element.scrollLeft+box.left+box.width/2-container.left-element.clientWidth/2,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }

  return <><div ref={track} id="review-carousel" className="review-track" tabIndex={0} role="region" aria-label="Приклади вражень" aria-roledescription="карусель"
    onKeyDown={event=>{
      const keys=["ArrowLeft","ArrowRight","Home","End"];
      if(!keys.includes(event.key)||event.altKey||event.ctrlKey||event.metaKey)return;
      event.preventDefault();
      move(event.key==="Home"?0:event.key==="End"?reviews.length-1:active+(event.key==="ArrowRight"?1:-1));
    }}>
    {reviews.map((review,index)=><article className="review" key={review.name} data-active={active===index} tabIndex={0} aria-label={`${review.name}, враження ${index+1} із ${reviews.length}`} onFocus={()=>move(index)}>
      <div className="review-face">
      <div className="review-person"><span className="avatar"><img src={publicAsset("figma/401b2.svg")} alt="" width="30" height="30" /><span>{review.initial}</span></span><h3>{review.name}</h3></div>
      <img className="stars" src={publicAsset('figma/6f960.svg')} alt="5 із 5 зірок" width="90" height="13" />
      <p>{review.text}</p>
      </div>
    </article>)}
  </div><div className="review-controls"><button className="desktop-review-arrow" type="button" aria-label="Попереднє враження" aria-controls="review-carousel" disabled={active===0} onClick={()=>move(active-1)}><ControlIcon name="back" /></button><nav className="review-pagination" aria-label="Навігація враженнями">{reviews.map((review,index)=><button type="button" key={review.name} aria-label={`Враження ${index+1} із ${reviews.length}`} aria-controls="review-carousel" aria-current={index===active?'true':undefined} onClick={()=>move(index)}><span aria-hidden="true" /></button>)}</nav><button className="desktop-review-arrow review-next" type="button" aria-label="Наступне враження" aria-controls="review-carousel" disabled={active===reviews.length-1} onClick={()=>move(active+1)}><ControlIcon name="back" /></button></div></>;
}
