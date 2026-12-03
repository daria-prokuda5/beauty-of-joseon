"use client";

import { publicAsset } from "@/lib/assets";
import { PRICE, money } from "@/lib/shop";
import { QuantityControl, useShop } from "./shop-provider";

export function SiteHeader() {
  const {count,open,go}=useShop();
  return <header className="site-header">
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
export function FooterLinks(){const {open}=useShop();return <div className="footer-links">{([['shipping-info','Доставка'],['payment-info','Оплата'],['returns-info','Повернення'],['contact-info','Контакти']] as const).map(([panel,label],index)=><span key={panel}>{index>0&&<span aria-hidden="true"> · </span>}<button type="button" onClick={()=>open(panel)}>{label}</button></span>)}</div>;}

const faq = [
  ["Для якої шкіри?","Підходить для більшості типів шкіри, зокрема сухої, комбінованої та тьмяної. Для чутливої шкіри спочатку протестуй засіб на невеликій ділянці."],
  ["Чи замінює крем?","Ні. Есенція — додатковий крок зволоження після вмивання. Далі можна нанести сироватку та завершити догляд кремом."],
  ["Чи можна щодня?","Так, зазвичай есенцію використовують щодня вранці й увечері після очищення. У ранковому догляді не забувай про SPF."],
  ["Як наносити есенцію?","Нанеси кілька крапель на долоні або ватний диск і м’яко розподіли по обличчю. Не змивай. Потім нанеси сироватку або крем."],
];
export function Faq(){return <div className="faq-list">{faq.map(([question,answer],index)=><details className={`faq-item faq-item-${index+1}`} key={question}><summary><span>{question}</span><img src={publicAsset("figma/4e161.svg")} alt="" width="24" height="24" /></summary><p>{answer}</p></details>)}</div>;}
