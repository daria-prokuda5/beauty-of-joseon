# Beauty of Joseon — Ginseng Essence Water

Перший етап адаптивної реалізації дизайну Figma: Next.js App Router, React, TypeScript, Tailwind CSS 4. Базовий макет — 393 × 6229 px. Десктопна композиція адаптована з мобільного макета, оскільки окремий desktop-фрейм не надано.

## Запуск

У поточному середовищі доступний портативний Node.js у `.tools`:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/dev.ps1
```

Зі встановленим Node.js 24 (така сама версія використовується в GitHub Actions):

```sh
npm install
npm run dev
npm run build
npm run typecheck
```

Перевірка сторінки у встановленому Google Chrome (під час роботи dev-сервера): `node scripts/verify.mjs`. Звіти та скриншоти зберігаються у `test-results/`.

Адреса: http://127.0.0.1:3000.

Для телефону використовуйте `http://<локальна-IP-комп’ютера>:3000`, підключивши обидва пристрої до однієї Wi-Fi мережі. Сервер слухає `0.0.0.0`; локальну IP-адресу можна переглянути командою `ipconfig`.

## GitHub Pages і статичний експорт

`next.config.ts` використовує `output: "export"`, `trailingSlash: true` та `basePath` зі змінної `NEXT_PUBLIC_BASE_PATH`. Після `npm run build` готовий сайт міститься в `out/`; сервер Next.js для нього не потрібний.

Збірка й перегляд під шляхом репозиторію (PowerShell):

```powershell
$env:NEXT_PUBLIC_BASE_PATH = '/beauty-of-joseon'
npm run build
npm start
```

Відкрити http://127.0.0.1:4173/beauty-of-joseon/. `npm start` запускає простий сервер статичних файлів з `out`, без fallback на головну сторінку для відсутніх ресурсів.

Для кореня домену видаліть змінну перед збіркою: `Remove-Item Env:NEXT_PUBLIC_BASE_PATH -ErrorAction SilentlyContinue`. Після зміни basePath завжди потрібна нова збірка.

Перевірки (під час роботи статичного сервера):

```powershell
node scripts/check-export.mjs
$env:TEST_URL = 'http://127.0.0.1:4173/beauty-of-joseon/'
node scripts/verify.mjs
node scripts/verify-videos.mjs
```

`check-export.mjs` перевіряє HTML, CSS, шрифти, копії всіх файлів `public` (включно з MP4), HTTP-відповіді та префікси ресурсів. `verify.mjs` перевіряє сторінку в Chrome на 320, 393, 768 і 1440 px з reduced motion: фон, постери, зображення, меню, перехід до покупки та помилки завантаження. `verify-videos.mjs` перевіряє реальне відтворення на 393 і 1440 px, одноразове завершення Hero/history/routine без повторного запуску при скролі, запуск/паузу циклічних відео за видимістю, геометрію, координати HTML-підписів routine, доступність заголовків і кнопок, зміну reduced motion та відсутність запитів MP4 за цієї настройки. Перед збіркою `check-videos.mjs` перевіряє наявність семи обов'язкових MP4.

`.github/workflows/deploy.yml` виконує `npm ci`, будує сайт, завантажує `out` і публікує його після push у `main`. Префікс береться з `actions/configure-pages`, тому він відповідає адресі GitHub Pages. У GitHub потрібно вибрати **Settings → Pages → Build and deployment → Source → GitHub Actions**. Додаткові секрети або персональний токен для workflow не потрібні.

Шляхи до файлів `public` формуються через `src/lib/assets.ts`. CSS отримує URL паперової текстури через змінну `--paper-image` із layout. Шрифти Fontsource збираються Next.js в `_next/static/media` з правильним basePath. `MediaSlot.src` додає префікс до шляху відео: на GitHub Pages це `/beauty-of-joseon/videos/<slot>.mp4`.

## Структура

- `src/app/page.tsx` — усі секції головної сторінки.
- `src/app/globals.css` — дизайн-токени, геометрія мобільного макета, адаптивні стилі.
- `src/app/layout.tsx` — локальні шрифти, мова та metadata.
- `src/components/media-slot.tsx` — сім відеоблоків із постерами, режимами одноразового й циклічного відтворення.
- `public/figma` — оригінальні ресурси макета.
- `ASSETS.md` — відповідність ресурсів та список відсутніх матеріалів.

Відео без звуку не мають елементів керування. Hero запускається автоматично один раз. Історія та інструкція запускаються один раз при появі відповідної секції; їх прокручування не перезапускає. Усі три залишають останній кадр після завершення. Routine — один вертикальний відеоряд із трьома HTML-підписами; на 393 px їхні координати від початку секції: 323, 600 і 890 px. Ця композиція центрована на більших екранах. Інгредієнти та текстура відтворюються циклічно у видимій області, призупиняються поза нею й продовжують відтворення з поточного часу після повернення. За `prefers-reduced-motion: reduce` видно лише постери, MP4 не завантажуються. Логіки кошика та checkout немає. Кнопки «Купити» ведуть до секції продукту; «Додати в кошик» неактивна. FAQ і посилання на повний склад залишаються статичними до отримання текстів. Меню відкривається, відгуки можна гортати горизонтально.

Оригінальні `public/images` збережено, п'ять роликів у `public/videos` отримали назви відповідних секцій без зміни вмісту. Figma не редагувалась.
