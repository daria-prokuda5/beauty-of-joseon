import { MediaSlot } from "@/components/media-slot";
import { publicAsset } from "@/lib/assets";

const asset = (file: string) => publicAsset(`figma/${file}`);
const ingredients = [
  { slot: "ginseng", image: "98a18.png", title: "Женьшень · Зволоження", text: "Допомагає утримувати вологу та підтримувати захисний бар’єр шкіри" },
  { slot: "niacinamide", image: "780bd.png", title: "Ніацинамід · Баланс", text: "Допомагає підтримувати баланс себуму й більш рівний тон" },
  { slot: "adenosine", image: "32473.png", title: "Аденозин · Гладкість шкіри", text: "Допомагає зменшити видимість дрібних ліній" },
] as const;

const reviews = [
  { name: "Марія", initial: "М", stars: "6f960.svg", rating: "5 із 5 зірок", text: "Легкий тонер, швидко вбирається. Шкіра після нього зволожена, без липкості." },
  { name: "Олена", initial: "О", stars: "64e0b.svg", rating: "4 із 5 зірок", text: "Використовую вранці й ввечері. Не стягує шкіру, добре підходить під крем." },
];

export default function Home() {
  return (
    <main id="top">
      <a className="skip-link" href="#ingredients">Перейти до складу</a>
      <section className="hero relative overflow-hidden" aria-labelledby="hero-title">
        <MediaSlot slot="hero" playOnce src="videos/hero.mp4" poster={publicAsset("videos/posters/hero.png")} label="Есенція Beauty of Joseon з женьшенем" className="hero-media" />
        <header className="site-header">
          <a className="brand" href="#top">Beauty of Joseon</a>
          <div className="header-actions">
            <span className="cart-placeholder" aria-label="Кошик — буде доступний на наступному етапі"><img src={asset("8ebff.svg")} alt="" width="24" height="24" /></span>
            <details className="menu">
              <summary aria-label="Відкрити навігацію"><img src={asset("02c85.svg")} alt="" width="25" height="16" /></summary>
              <nav aria-label="Головна навігація"><a href="#story">Про есенцію</a><a href="#ingredients">Склад і дія</a><a href="#routine">Як користуватися</a><a href="#reviews">Відгуки</a><a href="#faq">Запитання</a></nav>
            </details>
          </div>
        </header>
        <div className="hero-copy page-inset">
          <h1 id="hero-title">Женьшень для шкіри</h1>
          <p className="hero-description">Легка есенція для щоденного<br />зволоження.</p>
          <p className="product-identity">Ginseng Essence Water · 150 мл</p>
        </div>
        <a className="cta hero-cta" href="#purchase">Купити</a>
      </section>

      <section id="story" className="story paper relative overflow-hidden" aria-labelledby="story-title">
        <div className="history-art"><MediaSlot slot="history" playOnce src="videos/history.mp4" poster={publicAsset("videos/posters/history.png")} label="Ілюстрація женьшеню та есенції" className="history-media" /></div>
        <h2 id="story-title">Женьшень у Кореї<br />цінують століттями</h2>
        <img className="old-bracket" src={asset("46c8d.svg")} alt="" width="24" height="42" />
        <p className="old-root">Старий корінь</p>
        <img className="new-bracket" src={asset("599bb.svg")} alt="" width="23.1534" height="41.6283" />
        <p className="new-formula">Нова формула</p>
        <p className="story-description">Його корінь росте роками й здавна входить до головних рослин традиційної корейської медицини. У цій есенції — його вода та екстракти.</p>
      </section>

      <section id="ingredients" className="ingredients" aria-labelledby="ingredients-title">
        <h2 id="ingredients-title" className="text-center">Склад і дія</h2>
        <div className="ingredient-grid">
          {ingredients.map(item => <article className="ingredient text-center" key={item.slot}>
            <MediaSlot slot={item.slot} src={`videos/${item.slot}.mp4`} poster={asset(item.image)} label={item.title} />
            <h3>{item.title}</h3><p>{item.text}</p>
          </article>)}
        </div>
        <span className="full-ingredients">Переглянути повний склад</span>
      </section>

      <section className="texture relative overflow-hidden" aria-labelledby="texture-title">
        <MediaSlot slot="texture" src="videos/texture.mp4" poster={asset("9ac7c.png")} label="Легка водяниста текстура есенції" className="texture-media" />
        <div className="texture-copy page-inset"><h2 id="texture-title">Легка водяниста текстура</h2><p>Розподіляється по шкірі<br />без відчуття важкості.</p></div>
        <a className="cta texture-cta" href="#purchase">Купити</a>
      </section>

      <section id="routine" className="routine paper relative overflow-hidden" aria-labelledby="routine-title">
        <div className="routine-composition">
        <MediaSlot slot="routine" playOnce src="videos/routine.mp4" poster={publicAsset("videos/posters/routine.png")} label="Три кроки нанесення есенції" className="routine-media" />
        <h2 id="routine-title">Як користуватися есенцією</h2>
        <ol className="routine-steps">
          <li className="routine-step step-one"><p>Очисти шкіру</p></li>
          <li className="routine-step step-two"><p>Нанеси кілька крапель долонями або диском</p></li>
          <li className="routine-step step-three"><p>Заверши догляд кремом.<br />Вранці нанеси SPF.</p></li>
        </ol>
        <img className="routine-line line-one" src={asset("70188.svg")} alt="" width="149.628" height="260.566" />
        <img className="routine-line line-two" src={asset("12b84.svg")} alt="" width="156.638" height="262.517" />
        </div>
      </section>

      <section id="reviews" className="reviews" aria-labelledby="reviews-title">
        <h2 id="reviews-title">Відгуки покупців</h2><p className="swipe-hint">Гортай →</p>
        <div className="review-track" tabIndex={0} aria-label="Відгуки покупців, гортайте горизонтально">
          {reviews.map(review => <article className="review" key={review.name}>
            <div className="review-person"><span className="avatar"><img src={asset("401b2.svg")} alt="" width="30" height="30" /><span>{review.initial}</span></span><h3>{review.name}</h3></div>
            <img className="stars" src={asset(review.stars)} alt={review.rating} width="90" height="13" />
            <p>{review.text}</p>
          </article>)}
        </div>
      </section>

      <section id="faq" className="faq page-inset" aria-labelledby="faq-title">
        <h2 id="faq-title">Часті запитання</h2>
        <div className="faq-list">{["Для якої шкіри?", "Чи замінює крем?", "Чи можна щодня?", "Як наносити есенцію?"].map((question, i) => <div className={`faq-row faq-row-${i + 1}`} key={question}>
          <p>{question}</p><img src={asset("4e161.svg")} alt="" width="24" height="24" />
          <img className="faq-divider" src={asset(i === 3 ? "fcfcd.svg" : "3fcb2.svg")} alt="" width="353" height="1" />
        </div>)}</div>
      </section>

      <section id="purchase" className="purchase page-inset relative" aria-labelledby="purchase-title">
        <h2 id="purchase-title">Спробуй есенцію у своєму догляді</h2>
        <div className="purchase-art"><img className="purchase-botanical" src={asset("65820.png")} alt="" width="308" height="308" /><img className="purchase-bottle" src={asset("fc1fc.png")} alt="Beauty of Joseon Ginseng Essence Water, 150 мл" width="183" height="326" /></div>
        <h3 className="purchase-name">Ginseng Essence Water</h3>
        <p className="purchase-brand">Beauty of Joseon · 150 мл</p>
        <div className="purchase-controls"><div><p className="quantity-label">Кількість</p><div className="quantity" aria-label="Кількість: 1"><span>−</span><span>1</span><span>+</span></div></div><p className="price">598 ₴</p></div>
        <button className="cta purchase-cta" type="button" disabled>Додати в кошик</button>
        <div className="purchase-notes"><p>Доставку й оплату обереш під час оформлення.</p><p>Вартість доставки розраховується окремо.</p></div>
      </section>

      <footer className="footer page-inset"><div className="footer-content"><p className="footer-brand">Beauty of Joseon</p><p className="footer-tagline">Корейські традиції. Сучасний догляд.</p><p className="footer-links">Доставка · Оплата · Повернення · Контакти</p><p className="copyright">© Beauty of Joseon</p></div></footer>
    </main>
  );
}
