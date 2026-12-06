import { Hero } from "@/components/hero";
import { Routine } from "@/components/routine";
import { Reviews } from "@/components/reviews";
import { Ingredients } from "@/components/ingredients";
import { MediaSlot } from "@/components/media-slot";
import { publicAsset } from "@/lib/assets";
import { BuyButton, Faq, FooterLinks, PurchaseControls, SiteHeader } from "@/components/landing-controls";
import { StoryLabels } from "@/components/story-labels";

const asset = (file: string) => publicAsset(`figma/${file}`);
const ingredients = [
  { slot: "ginseng", image: "98a18.png", title: "Женьшень · Зволоження", text: "Допомагає утримувати вологу та підтримувати захисний бар’єр шкіри" },
  { slot: "niacinamide", image: "780bd.png", title: "Ніацинамід · Баланс", text: "Допомагає підтримувати баланс себуму й більш рівний тон" },
  { slot: "adenosine", image: "32473.png", title: "Аденозин · Гладкість шкіри", text: "Допомагає зменшити видимість дрібних ліній" },
] as const;

const reviews = [
  { name: "Марія", initial: "М", stars: "6f960.svg", rating: "5 із 5 зірок", text: "Легкий тонер, швидко вбирається. Шкіра після нього зволожена, без липкості." },
  { name: "Олена", initial: "О", stars: "64e0b.svg", rating: "4 із 5 зірок", text: "Використовую вранці й ввечері. Не стягує шкіру, добре підходить під крем." },
  { name: "Анна", initial: "А", text: "Дуже легка текстура, швидко вбирається. Використовую після вмивання перед кремом. Подобається, що немає липкості." },
  { name: "Софія", initial: "С", text: "Сподобалося, як есенція відчувається на шкірі. Вона водяниста, тому її зручно наносити навіть у кілька шарів." },
];

export default function Home() {
  return (
    <main id="top">
      <a className="skip-link" href="#ingredients">Перейти до складу</a>
      <SiteHeader />
      <Hero />

      <section id="story" className="story paper relative overflow-hidden" aria-labelledby="story-title">
        <div className="history-art"><MediaSlot slot="history" playOnce src="videos/history.mp4" poster={publicAsset("videos/posters/history.png")} label="Ілюстрація женьшеню та есенції" className="history-media" /></div>
        <h2 id="story-title">Женьшень у Кореї<br />цінують століттями</h2>
        <StoryLabels />
        <p className="story-description">Його корінь росте роками й здавна входить до головних рослин традиційної корейської медицини. У цій есенції — його вода та екстракти.</p>
      </section>

      <Ingredients items={ingredients} />

      <section className="texture relative overflow-hidden" aria-labelledby="texture-title">
        <MediaSlot slot="texture" src="videos/texture.mp4" poster={asset("9ac7c.png")} desktopSrc="videos/kling_20261207_VIDEO_A_5_second_1441_0.mp4" desktopPoster={publicAsset("videos/posters/texture-desktop.webp")} label="Легка водяниста текстура есенції" className="texture-media" />
        <div className="texture-copy page-inset"><h2 id="texture-title">Легка водяниста текстура</h2><p className="desktop-texture-subtitle">Розподіляється по шкірі без відчуття важкості.</p></div>
        <BuyButton className="texture-cta" />
      </section>

      <Routine />

      <section id="reviews" className="reviews" aria-labelledby="reviews-title">
        <div className="reviews-heading"><h2 id="reviews-title">Приклади вражень</h2></div>
        <Reviews reviews={reviews} />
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
