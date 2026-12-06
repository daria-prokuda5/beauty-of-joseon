"use client";

import {useEffect,useRef,useState} from "react";
import {publicAsset} from "@/lib/assets";

type Review={name:string;initial:string;stars?:string;rating?:string;text:string;prototype?:boolean};

export function Reviews({reviews}:{reviews:Review[]}){
  const track=useRef<HTMLDivElement>(null);
  const [active,setActive]=useState(0);
  useEffect(()=>{
    const element=track.current!;
    let frame=0;
    const measure=()=>{
      frame=0;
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
    const resize=new ResizeObserver(schedule);
    resize.observe(element);measure();
    element.addEventListener("scroll",schedule,{passive:true});
    return()=>{cancelAnimationFrame(frame);resize.disconnect();element.removeEventListener("scroll",schedule);};
  },[]);

  function move(index:number){
    const element=track.current!;
    const card=element.children[Math.max(0,Math.min(reviews.length-1,index))] as HTMLElement;
    const box=card.getBoundingClientRect(),container=element.getBoundingClientRect();
    element.scrollTo({left:element.scrollLeft+box.left+box.width/2-container.left-element.clientWidth/2,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }

  return <div ref={track} className="review-track" tabIndex={0} role="region" aria-label="Відгуки покупців" aria-roledescription="карусель"
    onKeyDown={event=>{
      const keys=["ArrowLeft","ArrowRight","Home","End"];
      if(!keys.includes(event.key)||event.altKey||event.ctrlKey||event.metaKey)return;
      event.preventDefault();
      move(event.key==="Home"?0:event.key==="End"?reviews.length-1:active+(event.key==="ArrowRight"?1:-1));
    }}>
    {reviews.map((review,index)=><article className="review" key={review.name} data-active={active===index} tabIndex={0} aria-label={`${review.name}, відгук ${index+1} із ${reviews.length}`} onFocus={()=>move(index)}>
      <div className="review-person"><span className="avatar"><img src={publicAsset("figma/401b2.svg")} alt="" width="30" height="30" /><span>{review.initial}</span></span><h3>{review.name}</h3></div>
      {review.prototype?<span className="stars review-prototype">Текст для прототипу</span>:<img className="stars" src={publicAsset(`figma/${review.stars}`)} alt={review.rating} width="90" height="13" />}
      <p>{review.text}</p>
    </article>)}
  </div>;
}
