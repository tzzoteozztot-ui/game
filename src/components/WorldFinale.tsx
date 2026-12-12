/**
 * Финал похода (просьба Артура 2026-12-12): после крепости главы 5 и сцены `after:dusk_fortress`,
 * а также по кнопке «Итоги похода» на карте — окно с итогами всего похода. Числа берутся из WorldState
 * и шапки лога похода (`campaignLogHead`), сохранения и баланс не меняются.
 */
import { useEffect, useMemo, useState } from 'react';
import { HERO_ITEMS, REGIONS, RegionDef, RES_NAMES, ResKey, WorldState, heroLevel } from '../campaign/world';
import { campaignLogHead, onCampaignLogReady } from '../campaign/worldLog';
import { BOONS } from '../game/config';
import { Ico, itemIcon, resIcon } from '../icons';

interface WorldFinaleProps {
  world: WorldState;
  region: RegionDef;
  onClose: () => void;
  onMenu: () => void;
}

const RES: ResKey[] = ['gold', 'wood', 'crystal'];

/** Усиления предмета по-русски — как в окне героя */
const perkNames = (perks: Record<string, number>) =>
  Object.entries(perks)
    .map(([id, n]) => {
      const b = BOONS.find((d) => d.id === id);
      return b ? `${b.name}${n > 1 ? ` ×${n}` : ''}` : '';
    })
    .filter(Boolean)
    .join(', ');

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-black/30 border border-[#2d2938] px-2 py-2 short:py-1 text-center leading-tight">
      <div className="text-base sm:text-lg short:text-sm font-black text-stone-100 tabular-nums">{value}</div>
      <div className="text-[10px] text-stone-400">{label}</div>
    </div>
  );
}

export function WorldFinale({ world, region, onClose, onMenu }: WorldFinaleProps) {
  const [, tick] = useState(0);
  // Лог похода читается из хранилища не сразу: когда прочитан — пересчитать победы
  useEffect(() => onCampaignLogReady(() => tick((n) => n + 1)), []);
  const lvl = heroLevel(world);
  const chapters = Object.keys(REGIONS).length;
  const campLevels = Object.values(world.camp).reduce((sum, n) => sum + n, 0);
  const items = useMemo(
    () => world.items.map((id) => HERO_ITEMS.find((d) => d.id === id)).filter((d): d is (typeof HERO_ITEMS)[number] => !!d),
    [world.items]
  );
  // Победы считает лог похода: он ведётся с начала похода и переживает главы, в отличие от `done`
  const log = campaignLogHead();
  const wins = log ? log.events.filter((e) => e.kind === 'battle-end' && e.outcome === 'victory').length : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-30 bg-black/80 overflow-y-auto" onClick={onClose}>
      <div className="min-h-full flex items-center justify-center p-2 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="world-finale-title"
          className="ui-frame p-3 sm:p-5 short:p-2 w-full max-w-2xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-center">
            <div className="text-[10px] short:text-[9px] uppercase tracking-[0.2em] text-stone-400">Поход Рена Корвина · {region.name}</div>
            <h2 id="world-finale-title" className="text-2xl sm:text-3xl short:text-xl font-black text-amber-300 leading-tight">
              Поход пройден
            </h2>
            <p className="text-sm short:text-xs text-stone-300 mt-1">Пять артефактов горят. Экспедиция окончена.</p>
          </div>

          <div className="grid grid-cols-3 gap-2 my-4 short:my-1.5 short:gap-1.5">
            <Stat label="дней в походе" value={String(world.day)} />
            <Stat label="глав пройдено" value={String(chapters)} />
            <Stat label="уровень Рена" value={String(lvl)} />
            <Stat label="побед в боях" value={wins === null ? '—' : String(wins)} />
            <Stat label="предметов" value={String(items.length)} />
            <Stat label="уровней лагеря" value={String(campLevels)} />
          </div>

          <div className="flex items-center justify-center gap-4 mb-4 short:mb-1.5 text-sm short:text-xs text-stone-200" title="Что осталось в обозе к концу похода">
            {RES.map((k) => (
              <span key={k} className="flex items-center gap-1 whitespace-nowrap">
                <Ico n={resIcon(k)} /> {world.res[k]} <span className="text-stone-500 text-[11px]">{RES_NAMES[k]}</span>
              </span>
            ))}
          </div>

          {items.length > 0 && (
            <div className="mb-4 short:mb-1.5 short:hidden">
              <div className="text-[10px] uppercase tracking-wider text-stone-400 text-center mb-1.5">Найдено в походе</div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {items.map((it) => (
                  <span
                    key={it.id}
                    title={`${it.text} ${perkNames(it.perks)}`}
                    className="inline-flex items-center gap-1 rounded bg-[#1f1c29] border border-[#2d2938] px-2 py-1 short:py-0.5 text-[11px] text-stone-200"
                  >
                    <Ico n={itemIcon(it.id)} /> {it.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button autoFocus className="flex-1 py-2.5 short:py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white font-bold" onClick={onClose}>
              Вернуться на карту
            </button>
            <button className="flex-1 py-2.5 short:py-1.5 rounded bg-[#2a2635] hover:bg-[#3a3448] font-bold" onClick={onMenu}>
              В меню
            </button>
          </div>
          <p className="text-[11px] text-stone-500 text-center mt-2 short:hidden">
            Карта осталась доступна: можно добрать необязательные бои. Новый поход — «Сохранения» → «Начать поход заново…».
          </p>
        </div>
      </div>
    </div>
  );
}
