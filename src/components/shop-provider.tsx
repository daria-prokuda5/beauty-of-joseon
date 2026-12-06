"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { publicAsset } from "@/lib/assets";
import { CART_KEY, DRAFT_KEY, PRICE, contactErrors, deliveryErrors, emptyDraft, money, quantity, readDraft, type Draft, type Errors } from "@/lib/shop";

const panels = ["menu", "cart", "contacts", "delivery", "payment", "review", "complete", "inci", "shipping-info", "payment-info", "returns-info", "contact-info"] as const;
type Panel = typeof panels[number];
const hashPanel = () => { const hash = window.location.hash.slice(1); return panels.includes(hash as Panel) ? hash as Panel : null; };
const steps: Panel[] = ["contacts", "delivery", "payment", "review"];
type Shop = { count:number; selected:number; setSelected:(value:number)=>void; add:()=>void; buyNow:()=>void; open:(panel:Panel)=>void; go:(section:string)=>void };
const Context = createContext<Shop | null>(null);
export function useShop() { const value=useContext(Context); if(!value) throw new Error("ShopProvider is missing"); return value; }

export function ShopProvider({ children }: { children: ReactNode }) {
  const [count,setCount]=useState(0);
  const [selected,setSelectedState]=useState(1);
  const [draft,setDraft]=useState<Draft>({...emptyDraft});
  const [ready,setReady]=useState(false);
  const [panel,setPanel]=useState<Panel|null>(null);
  const [errors,setErrors]=useState<Errors>({});
  const [completedCount,setCompletedCount]=useState(0);
  const [announcement,setAnnouncement]=useState("");
  const dialog=useRef<HTMLDialogElement>(null);
  const origin=useRef("top");
  const originScroll=useRef(0);
  const editing=useRef(false);
  const previousPanel=useRef<Panel|null>(null);
  const [menuClosing,setMenuClosing]=useState(false);
  const menuTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(menuTimer.current),[]);
  useEffect(()=>{if(panel!=="menu"){clearTimeout(menuTimer.current);setMenuClosing(false);}},[panel]);
  function afterMenu(action:()=>void){
    if(panel!=="menu"||matchMedia('(prefers-reduced-motion: reduce)').matches){action();return;}
    if(menuClosing)return;
    setMenuClosing(true);
    menuTimer.current=setTimeout(()=>{setMenuClosing(false);action();},320);
  }

  function open(next:Panel, replace=false, menuFinished=false) {
    if(panel==="menu"&&next!=="menu"&&!menuFinished){afterMenu(()=>open(next,replace,true));return;}
    if (!hashPanel()) {origin.current=window.location.hash.slice(1)||"top";originScroll.current=window.scrollY;}
    if(replace) { window.history.replaceState(null,"",`#${next}`); setPanel(next); }
    else if(window.location.hash!==`#${next}`) {window.history.pushState(null,"",`#${next}`);setPanel(next);}
    else setPanel(next);
  }
  function go(section:string) {
    afterMenu(()=>{
    editing.current=false;
    window.location.hash=section;
    setPanel(null);
    requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(section)?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})));
    });
  }
  const close=()=>{
    afterMenu(()=>{
    editing.current=false;
    window.history.pushState(null,"",`${window.location.pathname}${window.location.search}#${origin.current}`);
    setPanel(null);
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:originScroll.current,behavior:"instant"})));
    });
  };
  const setSelected=(value:number)=>setSelectedState(quantity(value));
  const add=()=> { setCount(value=>quantity(value+selected)); setAnnouncement("Товар додано в кошик"); open("cart"); };
  const buyNow=()=>{setCount(value=>value>0?value:1);open("cart");};
  const update=(key:keyof Draft,value:string|boolean)=> {setDraft(old=>({...old,[key]:value}));setErrors(old=>{const next={...old};delete next[key];return next;});};

  useEffect(()=>{
    try { const data=JSON.parse(localStorage.getItem(CART_KEY)||"null"); if(data && typeof data==="object") {setCount(typeof data.count==="number" && data.count>0?quantity(data.count):0);setSelectedState(quantity(data.selected));} } catch { /* A fresh cart is safe when stored data is unavailable or malformed. */ }
    try {setDraft(readDraft(JSON.parse(sessionStorage.getItem(DRAFT_KEY)||"null")));}catch { /* Keep the empty draft. */ }
    const sync=()=>setPanel(hashPanel());
    sync();setReady(true);
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  useEffect(()=>{if(ready)try{localStorage.setItem(CART_KEY,JSON.stringify({count,selected}));}catch{/* Keep working in memory if storage is blocked. */}},[ready,count,selected]);
  useEffect(()=>{if(ready)try{sessionStorage.setItem(DRAFT_KEY,JSON.stringify(draft));}catch{/* Draft still survives step navigation in memory. */}},[ready,draft]);
  useEffect(()=>{
    if(!ready || !panel || !steps.includes(panel))return;
    const index=steps.indexOf(panel);
    if(!count){open("cart",true);return;}
    if(index>0 && Object.keys(contactErrors(draft)).length){open("contacts",true);return;}
    if(index>1 && Object.keys(deliveryErrors(draft)).length)open("delivery",true);
  },[ready,panel,count,draft]); // Route guards also protect direct links and browser Back/Forward.
  useEffect(()=>{
    const element=dialog.current;
    if(!element)return;
    if(panel){
      if(!element.open)element.showModal();
      const oldOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
      element.scrollTop=0;
      requestAnimationFrame(()=>element.querySelector<HTMLElement>("[data-flow-heading]")?.focus({preventScroll:true}));
      return ()=>{document.body.style.overflow=oldOverflow;};
    }
    if(element.open)element.close();
  },[panel]);
  useEffect(()=>{if(previousPanel.current!==panel)setErrors({});previousPanel.current=panel;},[panel]);
  useEffect(()=>{
    if(panel==="cart" && count===0)requestAnimationFrame(()=>dialog.current?.querySelector<HTMLElement>("[data-flow-heading]")?.focus({preventScroll:true}));
  },[count,panel]);

  function back() {
    if(editing.current && steps.includes(panel!)){editing.current=false;open("review");return;}
    const index=steps.indexOf(panel!);
    if(index>=0)open(index===0?"cart":steps[index-1]);else close();
  }
  function validate(check:Errors) {
    setErrors(check);
    const first=Object.keys(check)[0];
    if(first){requestAnimationFrame(()=>dialog.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());return false;}
    return true;
  }
  function continueStep() {
    if(panel==="contacts" && !validate(contactErrors(draft)))return;
    if(panel==="delivery" && !validate(deliveryErrors(draft)))return;
    if(editing.current){editing.current=false;open("review");return;}
    open(panel==="contacts"?"delivery":panel==="delivery"?"payment":"review");
  }
  function edit(step:Panel){editing.current=true;open(step);}
  function complete(){
    const invalidContacts=contactErrors(draft); const invalidDelivery=deliveryErrors(draft);
    if(Object.keys(invalidContacts).length){open("contacts");return;}
    if(Object.keys(invalidDelivery).length){open("delivery");return;}
    if(!count){open("cart");return;}
    setCompletedCount(count);setCount(0);editing.current=false;
    // Replace the review entry so browser Back cannot confirm the same demo again.
    open("complete",true);
  }
  const stepIndex=steps.indexOf(panel!);
  const sectionHeading = panel==="contacts" ? (Object.keys(errors).length ? "Перевір дані" : "Оформлення") : panel==="delivery"?"Доставка":panel==="payment"?"Оплата":"Перевір замовлення";
  const heading=(text:string,className="")=><h2 data-flow-heading tabIndex={-1} className={className}>{text}</h2>;
  function field(key:keyof Draft,label:string,placeholder:string,type="text",autocomplete?:string) {
    return <div className={`flow-field ${errors[key]?"has-error":""}`}>
      <label htmlFor={`checkout-${key}`}>{label}</label>
      <input id={`checkout-${key}`} name={key} type={type} autoComplete={autocomplete} inputMode={type==="tel"?"tel":type==="email"?"email":"text"} value={String(draft[key])} placeholder={placeholder} maxLength={200} disabled={key==="branch"&&!draft.city.trim()}
        onChange={event=>update(key,event.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key]?`error-${key}`:undefined} required />
      {errors[key]&&<p className="field-error" id={`error-${key}`} role="alert">{errors[key]}</p>}
    </div>;
  }
  function summary(deliveryChosen=false) {return <div className="order-summary" aria-label="Сума замовлення" aria-live="polite">
    <div><span>Товар · {count} шт.</span><strong>{money(count*PRICE)}</strong></div>
    <div><span>Доставка</span><span className={deliveryChosen?"":"pending-delivery"}>{deliveryChosen?"За тарифом перевізника":"Розраховується після вибору"}</span></div>
    <div className="order-total"><strong>До сплати за товар</strong><strong>{money(count*PRICE)}</strong></div>
  </div>;}
  const product=(compact=false)=><div className={`cart-product ${compact?"compact":""}`}>
    <img src={publicAsset("figma/fc1fc.png")} width={compact?53:75} height={compact?94:132} alt="Ginseng Essence Water, 150 мл" />
    <div><h3>Ginseng Essence Water</h3><p>{compact?`150 мл · ${count} шт.`:"Есенціальний тонер · 150 мл"}</p><strong>{money((compact?count:1)*PRICE)}</strong>
      {!compact&&<div className="cart-product-actions"><QuantityControl value={count} onChange={setCount} label="Кількість у кошику" /><button type="button" className="text-action remove-product" onClick={()=>{setCount(0);setAnnouncement("Товар видалено з кошика");}}>Видалити</button></div>}
    </div>
  </div>;

  return <Context.Provider value={{count,selected,setSelected,add,buyNow,open,go}}>
    {children}
    <span className="sr-only" role="status">{announcement}</span>
    <dialog ref={dialog} className="flow-dialog" data-panel={panel} data-menu-closing={menuClosing} aria-labelledby="flow-title" onCancel={event=>{event.preventDefault();close();}}
      onKeyDown={event=>{
        if(event.key!=="Tab")return;
        const items=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length>0);
        const first=items[0],last=items[items.length-1];
        if(!first)return;
        const active=document.activeElement;
        if(event.shiftKey && (active===first || !items.includes(active as HTMLElement))){event.preventDefault();last.focus();}
        else if(!event.shiftKey && (active===last || !items.includes(active as HTMLElement))){event.preventDefault();first.focus();}
      }}>
      {panel&&<div className={`flow-screen flow-${panel}${panel==="contacts" && Object.keys(errors).length?" has-errors":""}`}>
        <header className="flow-header">
          <button type="button" className="icon-button" aria-label="Назад" onClick={back}><img src={publicAsset("figma/87c09.svg")} alt="" width="24" height="14.7279" /></button>
          <a href="#top" onClick={event=>{event.preventDefault();go("top");}}>Beauty of Joseon</a>
          <button type="button" className="icon-button close-flow" aria-label="Закрити" onClick={close}>✕</button>
        </header>
        <div id="flow-title" className="sr-only">{panel==="menu"?"Навігація":panel==="cart"?"Кошик":steps.includes(panel)?sectionHeading:panel==="complete"?"Демонстрацію завершено":"Інформація про продукт"}</div>

        {panel==="menu"&&<>
          <p className="flow-kicker">НАВІГАЦІЯ</p>{heading("Знайди свій шлях")}
          <nav className="flow-menu-links" aria-label="Навігація сайтом">{[["top","Про продукт"],["story","Чому женьшень"],["ingredients","Склад і дія"],["routine","Як користуватися"],["reviews","Відгуки"],["faq","Часті запитання"]].map(([id,text],index)=><a href={`#${id}`} key={id} onClick={event=>{event.preventDefault();go(id);}}><span>{String(index+1).padStart(2,"0")}</span>{text}</a>)}</nav>
          <button className="menu-cart" onClick={()=>open("cart")}>Кошик ({count})</button><button className="cta flow-primary" onClick={()=>go("purchase")}>Перейти до покупки</button><p className="flow-signature">Beauty of Joseon · Ginseng Essence Water</p>
        </>}
        {panel==="cart"&&(count>0?<>
          <p className="flow-kicker">ТВІЙ ВИБІР</p>{heading("Кошик")}{product()}{summary()}
          <p className="flow-note cart-note">Вартість доставки буде визначено після вибору способу доставки.</p>
          <button className="cta flow-primary" onClick={()=>{editing.current=false;open("contacts");}}>Оформити замовлення</button>
          <button className="flow-secondary" onClick={close}>Продовжити перегляд</button>
        </>:<div className="empty-cart">
          {heading("Кошик порожній")}<div className="empty-symbol"><img src={publicAsset("figma/a5e31.svg")} alt="" width="68" height="61" /></div>
          <p>У кошику поки немає товарів.</p><p>Повернися до товару, щоб додати його до кошика.</p>
          <button className="cta flow-primary" onClick={()=>go("purchase")}>Переглянути есенцію</button><p className="flow-signature">Beauty of Joseon · Ginseng Essence Water</p>
        </div>)}

        {stepIndex>=0&&<>
          <nav className="checkout-progress" aria-label="Етапи оформлення">{["Контакти","Доставка","Оплата","Перевірка"].map((label,index)=><div key={label} className={index<=stepIndex?"reached":""} aria-current={index===stepIndex?"step":undefined}>{index<stepIndex?<button onClick={()=>open(steps[index])}>{label}</button>:<span>{label}</span>}</div>)}</nav>
          {heading(sectionHeading,"checkout-title")}
          <p className="flow-kicker checkout-kicker">{["01 / КОНТАКТНІ ДАНІ","02 / СПОСІБ ОТРИМАННЯ","03 / СПОСІБ ОПЛАТИ","04 / ПЕРЕД ПІДТВЕРДЖЕННЯМ"][stepIndex]}</p>
          {panel==="contacts"&&<form noValidate onSubmit={event=>{event.preventDefault();continueStep();}}>
            {!Object.keys(errors).length&&<p className="checkout-intro">Замовлення без створення акаунта</p>}
            {field("fullName","Ім’я та прізвище","Олена Коваль","text","name")}
            {field("phone","Номер телефону","+380 00 000 00 00","tel","tel")}
            {field("email","Email для підтвердження","name@example.com","email","email")}
            <label className={`consent ${errors.consent?"has-error":""}`}><input type="checkbox" name="consent" checked={draft.consent} onChange={event=>update("consent",event.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent?"error-consent":undefined} /><span>Погоджуюся з умовами покупки та обробкою даних</span></label>
            {errors.consent&&<p className="field-error" id="error-consent" role="alert">{errors.consent}</p>}
            <p className="flow-note">{Object.keys(errors).length?"Виправ підсвічені поля — введені дані збережуться.":"Контакти потрібні для підтвердження та доставки замовлення."}</p>
            {!Object.keys(errors).length&&summary()}<button className="cta flow-primary" type="submit">{editing.current?"Повернутися до перевірки":"Далі · до доставки"}</button>
          </form>}
          {panel==="delivery"&&<form noValidate onSubmit={event=>{event.preventDefault();continueStep();}}>
            <fieldset className="choice-group"><legend className="sr-only">Спосіб доставки</legend>
              <Choice name="delivery" value="branch" selected={draft.delivery} onChange={value=>update("delivery",value)} title="До відділення / поштомату" description="Вартість — за тарифом обраного перевізника" />
              <Choice name="delivery" value="courier" selected={draft.delivery} onChange={value=>update("delivery",value)} title="Кур’єром за адресою" description="Наявність і вартість уточнюються" />
            </fieldset>
            {field("city","Місто / населений пункт","Оберіть місто","text","address-level2")}
            <div className="flow-field"><label htmlFor="checkout-carrier">Служба доставки</label><select id="checkout-carrier" name="carrier" value={draft.carrier} onChange={event=>update("carrier",event.target.value)}><option>Нова пошта</option><option>Укрпошта</option></select></div>
            {draft.delivery==="branch"?field("branch","Відділення або поштомат","Оберіть відділення"):field("address","Адреса доставки","Вулиця, будинок, квартира","text","street-address")}
            <p className="flow-note delivery-note">Доставка сплачується окремо за тарифом перевізника. Ціна товару — {money(PRICE)}.</p>
            <button className="cta flow-primary" type="submit">{editing.current?"Повернутися до перевірки":"Далі · до оплати"}</button><button type="button" className="flow-secondary" onClick={back}>← Повернутися до контактів</button>
          </form>}
          {panel==="payment"&&<>
            <fieldset className="choice-group"><legend className="sr-only">Спосіб оплати</legend>
              <Choice name="payment" value="receipt" selected={draft.payment} onChange={value=>update("payment",value)} title="Оплата при отриманні" description="Можлива комісія перевізника при післяплаті. Точна сума залежить від його тарифу." />
              <Choice name="payment" value="card" selected={draft.payment} onChange={value=>update("payment",value)} title="Банківська картка онлайн" description="Демонстраційний вибір. Дані картки не збираються, оплата не виконується." />
            </fieldset>
            <p className="flow-kicker summary-kicker">ПІДСУМОК</p>{summary(true)}
            <p className="flow-note payment-note">{money(count*PRICE)} — вартість товару. Доставку оплачує одержувач окремо.</p>
            <button className="cta flow-primary" onClick={continueStep}>{editing.current?"Повернутися до перевірки":"Перевірити замовлення"}</button><button className="flow-secondary" onClick={back}>← Повернутися до доставки</button>
          </>}
          {panel==="review"&&<>
            {product(true)}
            <ReviewBlock title="ОДЕРЖУВАЧ" edit={()=>edit("contacts")}><p>{draft.fullName}</p><p>{draft.phone}<br />{draft.email}</p></ReviewBlock>
            <ReviewBlock title="ДОСТАВКА" edit={()=>edit("delivery")}><p>{draft.carrier} · {draft.city}</p><p>{draft.delivery==="branch"?draft.branch:`Кур’єром · ${draft.address}`}</p></ReviewBlock>
            <ReviewBlock title="ОПЛАТА" edit={()=>edit("payment")}><p>{draft.payment==="receipt"?"При отриманні":"Банківська картка онлайн (демо)"}</p></ReviewBlock>
            {summary(true)}<p className="review-note">{money(count*PRICE)} — вартість товару. Доставка оплачується окремо за тарифом перевізника. Це демонстраційний checkout без надсилання замовлення.</p>
            <button className="cta flow-primary" onClick={complete}>Підтвердити замовлення</button><button className="flow-secondary" onClick={back}>← Назад до оплати</button>
          </>}
        </>}
        {panel==="complete"&&<div className="demo-complete">
          <div className="complete-symbol" aria-hidden="true">✓</div>{heading("Дякуємо за твій вибір")}
          <p>Замовлення не надіслано магазину. Оплату не виконано.</p>
          <div className="flow-note"><p>Ginseng Essence Water · {completedCount} шт.</p></div>
          <button className="cta flow-primary" onClick={()=>go("top")}>Повернутися на головну</button>
        </div>}
        {panel==="inci"&&<div className="info-content">{heading("Повний склад INCI")}<p>Water, Butylene Glycol, Glycerin, Propanediol, Niacinamide, 1,2-Hexanediol, Panax Ginseng Root Water, Hydroxyacetophenone, Glyceryl Glucoside, Panthenol, Xanthan Gum, Allantoin, Dipotassium Glycyrrhizate, Adenosine, Dextrin, Theobroma Cacao (Cocoa) Extract, Disodium EDTA, Glucose, Panax Ginseng Callus Culture Extract, Panax Ginseng Root Extract, Panax Ginseng Berry Extract, Ethylhexylglycerin, Lactobacillus/Panax Ginseng Root Ferment Filtrate, Sodium Hyaluronate.</p><p>Склад за даними виробника. Звіряй із переліком на упаковці.</p><a className="text-action" href="https://beautyofjoseon.com/products/ginseng-essence-water" target="_blank" rel="noopener noreferrer">Джерело — Beauty of Joseon</a><button className="cta flow-primary" onClick={close}>Повернутися до продукту</button></div>}
        {panel?.endsWith("-info")&&<div className="info-content">
          {heading(panel==="shipping-info"?"Доставка":panel==="payment-info"?"Оплата":panel==="returns-info"?"Повернення":"Контакти")}
          <p>{panel==="shipping-info"?"Доступний вибір відділення / поштомату або кур’єрської доставки. Вартість визначається тарифами обраного перевізника й оплачується окремо.":panel==="payment-info"?"У прототипі можна обрати оплату при отриманні або банківською карткою онлайн. Дані картки не збираються, платіж не виконується.":panel==="returns-info"?"Це демонстраційний сайт: реальні покупки та повернення тут не оформлюються. Умови реальних покупок перевіряй у продавця.":"Це інтерактивний прототип без зв’язку з магазином. Для інформації про бренд відвідай офіційний сайт Beauty of Joseon."}</p>
          {panel==="contact-info"&&<a className="text-action" href="https://beautyofjoseon.com" target="_blank" rel="noopener noreferrer">Офіційний сайт Beauty of Joseon</a>}
          <button className="cta flow-primary" onClick={close}>Повернутися до покупок</button>
        </div>}
      </div>}
    </dialog>
  </Context.Provider>;
}

function Choice({name,value,selected,onChange,title,description}:{name:string;value:string;selected:string;onChange:(value:string)=>void;title:string;description:string}) {
  return <label className={`choice ${selected===value?"selected":""}`}><input type="radio" name={name} value={value} checked={selected===value} onChange={()=>onChange(value)} /><span><strong>{title}</strong><small>{description}</small></span></label>;
}
function ReviewBlock({title,edit,children}:{title:string;edit:()=>void;children:ReactNode}) {return <section className="review-block"><h3>{title}</h3><button className="text-action" onClick={edit} aria-label={`Редагувати: ${title}`}>Змінити</button>{children}</section>;}
export function QuantityControl({value,onChange,label}:{value:number;onChange:(value:number)=>void;label:string}) {
  return <div className="quantity" role="group" aria-label={label}><button type="button" onClick={()=>onChange(Math.max(1,value-1))} disabled={value<=1} aria-label={`Зменшити: ${label}`}>−</button><output aria-live="polite">{value}</output><button type="button" onClick={()=>onChange(quantity(value+1))} disabled={value>=99} aria-label={`Збільшити: ${label}`}>+</button></div>;
}
