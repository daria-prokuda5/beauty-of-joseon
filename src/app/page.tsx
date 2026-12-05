import { Hero } from "@/components/hero";
import { Routine } from "@/components/routine";
import { MediaSlot } from "@/components/media-slot";
import { publicAsset } from "@/lib/assets";
import { Faq, FooterLinks, IngredientsButton, PurchaseControls } from "@/components/landing-controls";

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
      <Hero />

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
        <IngredientsButton />
      </section>

      <section className="texture relative overflow-hidden" aria-labelledby="texture-title">
        <MediaSlot slot="texture" src="videos/texture.mp4" poster={asset("9ac7c.png")} label="Легка водяниста текстура есенції" className="texture-media" />
        <div className="texture-copy page-inset"><h2 id="texture-title">Легка водяниста текстура</h2><p>Розподіляється по шкірі<br />без відчуття важкості.</p></div>
        <a className="cta texture-cta" href="#purchase">Купити</a>
      </section>

      <Routine />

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
        <Faq />
      </section>

      <section id="purchase" className="purchase page-inset relative" aria-labelledby="purchase-title">
        <h2 id="purchase-title">Спробуй есенцію у своєму догляді</h2>
        <div className="purchase-art"><img className="purchase-botanical" src={asset("65820.png")} alt="" width="308" height="308" /><img className="purchase-bottle" src={asset("fc1fc.png")} alt="Beauty of Joseon Ginseng Essence Water, 150 мл" width="183" height="326" /></div>
        <h3 className="purchase-name">Ginseng Essence Water</h3>
        <p className="purchase-brand">Beauty of Joseon · 150 мл</p>
        <PurchaseControls />
        <div className="purchase-notes"><p>Доставку й оплату обереш під час оформлення.</p><p>Вартість доставки розраховується окремо.</p></div>
      </section>

      <footer className="footer page-inset"><div className="footer-content"><p className="footer-brand">Beauty of Joseon</p><p className="footer-tagline">Корейські традиції. Сучасний догляд.</p><FooterLinks /><p className="copyright">© Beauty of Joseon</p></div></footer>
    </main>
  );
}
