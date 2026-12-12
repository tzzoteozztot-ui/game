# Тёмный рубеж

Браузерная tower defence в стиле тёмного фэнтези. React 19 + Vite 8 + TypeScript + Tailwind 4,
игровой движок свой (Canvas 2D, без игровых библиотек), звук синтезируется через Web Audio.
Фигуры башен, врагов и боссов — спрайты из `public/sprites/` ([спрайты](docs/SPRITES.md)); всё
остальное рисуется кодом. Проект начат в Google AI Studio, его остатки убраны.

Владелец — Артур, играет сам, на телефоне и компьютере (macOS). Общение — по-русски.

Этот файл — **индекс документации**. Правила работы для любого ИИ-помощника (Codex, Gemini CLI,
Cursor, Claude Code) и команды сведены в [`AGENTS.md`](AGENTS.md); состояние проекта, принятые
решения и открытые вопросы — в [`docs/PASSPORT.md`](docs/PASSPORT.md).

## Документация

| Документ | О чём |
|---|---|
| [`AGENTS.md`](AGENTS.md) | правила работы, команды, проверки, ограничения |
| [`docs/PASSPORT.md`](docs/PASSPORT.md) | состояние, решения, открытые вопросы, как продолжить |
| [`docs/CODE_MAP.md`](docs/CODE_MAP.md) | карта кода: файлы, движок, экраны, сохранения, ключи `localStorage` |
| [`docs/GAME_RULES.md`](docs/GAME_RULES.md) | игровые правила и механики кратко, числа |
| [`docs/SPRITES.md`](docs/SPRITES.md) | спрайты, иконки, картинки боя и карты |
| [`docs/roadmap.md`](docs/roadmap.md) | дорожная карта |
| [`docs/PROMPT.md`](docs/PROMPT.md) | стартовый промт для нового чата с ИИ |

Лор, отчёты, аудиты, дизайн и пайплайн графики, промты для графических ИИ — остальные файлы и
папки в `docs/`.

## Проверка после каждой правки

```bash
npm run lint && npm test && npm run build
```

Выкладка — `.github/workflows/pages.yml`: на каждом PR проверки, при вливании в `main` сборка
уезжает на GitHub Pages.
