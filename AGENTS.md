# Тёмный рубеж — инструкции для ИИ-помощников

Браузерная tower defence (React 19 + Vite + TypeScript + Tailwind, свой движок на Canvas 2D). Владелец — Артур, общение по-русски.

**Сначала прочитать:** `docs/PASSPORT.md` (состояние, решения, открытые вопросы, как продолжить) и `CLAUDE.md` (индекс документации: карта кода — `docs/CODE_MAP.md`, правила и механики — `docs/GAME_RULES.md`, спрайты — `docs/SPRITES.md`; код главнее любого документа).

## Главное

- Интерфейс игры только по-русски. Комментарии и идентификаторы — как в окружающем коде.
- Без внешних сервисов, кроме необязательного аккаунта Supabase (`src/cloud.ts`). Репозиторий публичный: никаких секретов, `.env`, `service_role`, личных данных в коммитах.
- Баланс (`src/game/config.ts`, формулы `src/game/rules.ts`) и механику с числами менять только по просьбе Артура; рефакторинг без смены поведения можно.
- Одна правка — один коммит. После каждой: `npm run lint && npm test && npm run build`.
- Работать в отдельной ветке, PR в `main`. Правки, не влияющие на баланс, при зелёном CI вливать без «да» Артура (решение 2026-11-12); правки баланса — только после его слова. Если неясно, влияет ли правка на баланс, — спросить.
- Работает и на телефоне (касания, альбомная ориентация), и с клавиатуры. Пути к ресурсам относительные (`sprites/…`).
- Без браузерных `confirm`/`alert`/`prompt` (они выводят из полного экрана): вопросы — `askConfirm`/`askText` из `components/AskDialog.tsx` (окно `AskHost` стоит в App). Кнопка «Во весь экран» в правом верхнем углу — `FullscreenCorner` на всех экранах вне боя и в меню паузы.
- Если задачу можно понять двояко или равноценных вариантов несколько — спросить Артура коротко (2–3 варианта, критерий, рекомендация); иначе решать самому.
- Менять поведение — обновлять `docs/CODE_MAP.md` (и `docs/GAME_RULES.md`, если затронуты правила и числа); менять формулы или карты — обновлять `src/game/logic.test.ts`.

## Делегирование Codex (экономия токенов)

На Mac Артура есть Codex CLI (входит в подписку ChatGPT, токены DeepSeek не тратит). Тяжёлые и
объёмные задачи — аудит многих файлов, длинный анализ, крупные правки — по умолчанию отдавай ему,
а за собой оставь постановку, план и приёмку:

```bash
~/Documents/deepseek-harness/default-workspace/codex-ask.sh "задача" <папка>      # read-only
~/Documents/deepseek-harness/default-workspace/codex-ask.sh -w "задача" <папка>   # с правом записи
```

После — `npm run lint && npm test && npm run build` и просмотр `git diff`.

## Команды

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint    # tsc --noEmit
npm test        # src/game/logic.test.ts
npm run build   # dist/
```

Лор, дорожная карта, отчёты и промты для графических ИИ — в `docs/`.

Тест баланса ботом: поднять `npm run dev`, затем `node scripts/balance_sim.mjs out.json [--runs=N] [--only=endless|campaign|mono|brawl] [--race=…]` (нужен Playwright; итог — JSON). Пробные числа без правки кода: `--set=siege.attack.shaman.range=2,lives.start=300`; после правки `config.ts` перезапустить дев-сервер.

CI: `.github/workflows/pages.yml` на каждом PR гоняет lint, тест и сборку, при вливании в `main` выкладывает `dist/` на GitHub Pages (https://tzzoteozztot-ui.github.io/game/). Ветка `main` защищена: обязательный чек `build`.
