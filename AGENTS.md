<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Обов'язковий порядок завершення завдань

Ці правила діють для всього проєкту та всіх його підкаталогів.

1. Після кожного завдання перевіряй production build для GitHub Pages із `NEXT_PUBLIC_BASE_PATH=/beauty-of-joseon`:
   - PowerShell: `$env:NEXT_PUBLIC_BASE_PATH = '/beauty-of-joseon'`, потім `npm run build`.
   - Bash: `NEXT_PUBLIC_BASE_PATH=/beauty-of-joseon npm run build`.
2. Лише після успішної збірки перевір зміни, створи commit із файлами поточного завдання та виконай `git push origin main`. Перед push переконайся, що поточна гілка — `main`; не використовуй force push.
3. Якщо збірка неуспішна, не виконуй push. Виправ помилки в межах завдання та повтори збірку. Якщо виправлення заблоковано, повідом причину й залиш зміни локально.
4. Не змінюй сторонніх частин сайту. Зберігай дизайн, тексти, ресурси й поведінку поза межами поточного завдання. Не включай до commit сторонні зміни користувача.
5. Не додавай секрети до Git: паролі, токени, приватні ключі, файли облікових даних або заповнені `.env`-файли. Перед commit перевір staged diff і список файлів; не додавай `node_modules`, `out`, `.next` та інші службові файли. Для авторизації використовуй Git Credential Manager, а не токени у файлах чи URL репозиторію.
6. Після push перевір, що hash віддаленої гілки `origin/main` відповідає створеному commit. Повідом результат збірки, hash commit і результат push; не стверджуй, що push чи deployment успішні без підтвердження.

Тримай цей розділ поза автоматично згенерованими блоками Next.js та зберігай його під час оновлень цих блоків.
