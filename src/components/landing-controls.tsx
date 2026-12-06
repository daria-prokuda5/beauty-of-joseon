"use client";

import {useEffect,useRef,useState} from "react";
import { publicAsset } from "@/lib/assets";
import { PRICE, money } from "@/lib/shop";
import { QuantityControl, useShop } from "./shop-provider";
import {ControlIcon} from './control-icon';

export function SiteHeader() {
  const {count,added,open,go}=useShop();
  const header=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(!added||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animation=header.current?.querySelector('.cart-trigger img')?.animate([{transform:'scale(1)'},{transform:'scale(1.1)',offset:.45},{transform:'scale(1)'}],{duration:250,easing:'ease-out'});
    return()=>animation?.cancel();
  },[added]);
  useEffect(()=>{
    const element=header.current!,dialog=document.querySelector<HTMLDialogElement>('.flow-dialog');
    let frame=0,last=Math.max(0,scrollY),anchor=last,direction=0,locked=!!dialog?.open;
    const show=()=>{element.dataset.hidden='false';};
    const measure=()=>{
      frame=0;
      // Clamp Safari's rubber-band scroll at both document edges.
      const y=Math.max(0,Math.min(scrollY,Math.max(0,document.documentElement.scrollHeight-innerHeight)));
      const delta=y-last;
      if(locked||y<=8){show();anchor=y;direction=0;}
      else if(Math.abs(delta)>.01){
        const next=delta>0?1:-1;
        if(next!==direction){anchor=last;direction=next;}
        if(direction===1&&y>element.offsetHeight&&y-anchor>=12)element.dataset.hidden='true';
        if(direction===-1&&anchor-y>=16)show();
      }
      last=y;
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    const observer=new MutationObserver(()=>{locked=!!dialog?.open;last=Math.max(0,scrollY);anchor=last;direction=0;if(locked)show();});
    if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']});
    window.addEventListener('scroll',schedule,{passive:true});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);};
  },[]);
  return <header ref={header} className="site-header" data-hidden="false">
    <a className="brand" href="#top" onClick={event=>{event.preventDefault();go("top");}}>Beauty of Joseon</a>
    <div className="header-actions">
      <button type="button" className="icon-button cart-trigger" aria-label={`Відкрити кошик (${count})`} onClick={()=>open("cart")}><img src={publicAsset("figma/8ebff.svg")} alt="" width="24" height="24" /></button>
      <button type="button" className="icon-button menu-trigger" aria-label="Відкрити навігацію" onClick={()=>open("menu")}><img src={publicAsset("figma/02c85.svg")} alt="" width="25" height="16" /></button>
    </div>
  </header>;
}
export function PurchaseControls() {
  const {selected,setSelected,add}=useShop();
  return <>
    <div className="purchase-controls"><div><p className="quantity-label">Кількість</p><QuantityControl value={selected} onChange={setSelected} label="Кількість товару" /></div><p className="price">{money(PRICE)}</p></div>
    <button className="cta purchase-cta" type="button" onClick={add}>Додати в кошик</button>
  </>;
}
export function IngredientsButton() {const {open}=useShop();return <button type="button" className="full-ingredients" onClick={()=>open("inci")}>Переглянути повний склад</button>;}
export function BuyButton({className}:{className:string}){const {buyNow}=useShop();return <button type="button" className={`cta ${className}`} onClick={buyNow}>Купити</button>;}
export function FooterLinks(){const {open}=useShop();return <div className="footer-links">{([['shipping-info','Доставка'],['payment-info','Оплата'],['returns-info','Повернення'],['contact-info','Контакти']] as const).map(([panel,label],index)=><span key={panel}>{index>0&&<span aria-hidden="true"> · </span>}<button type="button" onClick={()=>open(panel)}>{label}</button></span>)}</div>;}

const faq = [
  ["Для якої шкіри?","Підходить для більшості типів шкіри, зокрема сухої, комбінованої та тьмяної. Для чутливої шкіри спочатку протестуй засіб на невеликій ділянці."],
  ["Чи замінює крем?","Ні. Есенція — додатковий крок зволоження після вмивання. Далі можна нанести сироватку та завершити догляд кремом."],
  ["Чи можна щодня?","Так, зазвичай есенцію використовують щодня вранці й увечері після очищення. У ранковому догляді не забувай про SPF."],
  ["Як наносити есенцію?","Нанеси кілька крапель на долоні або ватний диск і м’яко розподіли по обличчю. Не змивай. Потім нанеси сироватку або крем."],
];
function FaqItem({question,answer,index}:{question:string;answer:string;index:number}){
  const element=useRef<HTMLDetailsElement>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const frame=useRef(0);
  const [expanded,setExpanded]=useState(false);
  const [enhanced,setEnhanced]=useState(false);
  useEffect(()=>{setEnhanced(true);return()=>{clearTimeout(timer.current);cancelAnimationFrame(frame.current);};},[]);
  const toggle=()=>{
    clearTimeout(timer.current);cancelAnimationFrame(frame.current);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(expanded){
      setExpanded(false);
      if(reduced)element.current!.open=false;
      else timer.current=setTimeout(()=>{if(element.current)element.current.open=false;},300);
    }else{
      element.current!.open=true;
      if(reduced)setExpanded(true);
      else frame.current=requestAnimationFrame(()=>{frame.current=requestAnimationFrame(()=>setExpanded(true));});
    }
  };
  return <details ref={element} className={`faq-item faq-item-${index+1}`} data-expanded={expanded} data-enhanced={enhanced}>
    <summary aria-expanded={enhanced?expanded:undefined} aria-controls={`faq-answer-${index}`} onClick={event=>{event.preventDefault();toggle();}}><span>{question}</span><span className="faq-indicator"><ControlIcon name="plus" /></span></summary>
    <div className="faq-answer" id={`faq-answer-${index}`} aria-hidden={enhanced?!expanded:undefined}><div><p>{answer}</p></div></div>
  </details>;
}
export function Faq(){return <div className="faq-list">{faq.map(([question,answer],index)=><FaqItem key={question} question={question} answer={answer} index={index} />)}</div>;}
