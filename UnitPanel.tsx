import React from 'react';
import {
  Footprints,
  HeartPulse,
  Package,
  Shield,
  Sparkles,
  Swords,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { FACTION_META, TERRAIN_DATA } from '../data/terrain';
import { getRestCost } from '../engine/economy';
import { getUnitManpower } from '../engine/helpers';
import { getSupplyTier } from '../engine/supply';
import { GameState, Unit } from '../types/game';

interface UnitPanelProps {
  state: GameState;
  unit: Unit;
  onFortify: (unitId: string) => void;
  onRest: (unitId: string) => void;
  onClose: () => void;
}

export const UnitPanel: React.FC<UnitPanelProps> = ({
  state,
  unit,
  onFortify,
  onRest,
  onClose,
}) => {
  const faction = FACTION_META[unit.faction];
  const node = state.nodes[unit.nodeId];
  const terrain = TERRAIN_DATA[node.terrain];
  const supTier = getSupplyTier(unit.supply);
  const restCost = getRestCost(state);
  const isRoc = unit.side === 'ROC';

  const canFortify = isRoc && unit.mp > 0 && !unit.hasAttacked && unit.entrenchment < 3;
  const canAffordRest =
    state.stats.money >= restCost.money &&
    state.stats.ammo >= restCost.ammo &&
    state.stats.manpower >= restCost.manpower;
  const needsRest = unit.hp < unit.maxHp || unit.org < unit.maxOrg;
  const canRest =
    isRoc && unit.mp > 0 && !unit.hasAttacked && unit.supply >= 25 && canAffordRest && needsRest;

  return (
    <aside className="w-[292px] parchment-panel rounded-md overflow-hidden flex flex-col text-ink-900 shadow-dossier shrink-0">
      {/* 標題帶 */}
      <div
        className="px-3 py-2 text-parchment-50 flex items-start justify-between gap-2"
        style={{ backgroundColor: isRoc ? '#234470' : '#852821' }}
      >
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 font-medium">
              {faction.name}
            </span>
            <span className="text-[10px] font-mono opacity-80">Lv.{unit.experience}</span>
          </div>
          <h3 className="font-serif font-bold text-sm mt-0.5 leading-snug">{unit.name}</h3>
          <div className="text-[11px] opacity-85">
            駐地：{node.name}（{terrain.name}）
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-xs px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/40 cursor-pointer"
          title="取消選取"
        >
          ✕
        </button>
      </div>

      {/* 內容區 */}
      <div className="p-3 space-y-2.5 text-xs overflow-y-auto max-h-[calc(100vh-140px)]">
        {/* 雙血條 */}
        <div className="space-y-1.5">
          <div>
            <div className="flex justify-between text-[11px] mb-0.5">
              <span className="font-medium">兵力強度（HP）</span>
              <span className="font-mono font-semibold">
                {unit.hp}/{unit.maxHp}（約 {getUnitManpower(unit).toLocaleString()} 人）
              </span>
            </div>
            <div className="h-2 rounded bg-ink-900/15 overflow-hidden">
              <div
                className="h-full transition-all"
                style={{
                  width: `${(unit.hp / unit.maxHp) * 100}%`,
                  backgroundColor: unit.hp > 60 ? '#2f7d4b' : unit.hp > 35 ? '#c2831d' : '#b91c1c',
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-0.5">
              <span className="font-medium">組織度／士氣（ORG）</span>
              <span className="font-mono font-semibold">
                {unit.org}/{unit.maxOrg}
              </span>
            </div>
            <div className="h-2 rounded bg-ink-900/15 overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-all"
                style={{ width: `${(unit.org / unit.maxOrg) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* 核心作戰參數格 */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="bg-parchment-50/80 border border-parchment-300 rounded py-1 px-1">
            <div className="text-[10px] text-ink-600 flex items-center justify-center gap-0.5">
              <Swords className="w-3 h-3" /> 攻擊
            </div>
            <div className="font-mono font-bold text-sm">{unit.attack}</div>
          </div>
          <div className="bg-parchment-50/80 border border-parchment-300 rounded py-1 px-1">
            <div className="text-[10px] text-ink-600 flex items-center justify-center gap-0.5">
              <Shield className="w-3 h-3" /> 防禦
            </div>
            <div className="font-mono font-bold text-sm">{unit.defense}</div>
          </div>
          <div className="bg-parchment-50/80 border border-parchment-300 rounded py-1 px-1">
            <div className="text-[10px] text-ink-600 flex items-center justify-center gap-0.5">
              <Sparkles className="w-3 h-3" /> 重砲
            </div>
            <div className="font-mono font-bold text-sm">{unit.artillery}</div>
          </div>
        </div>

        {/* 行動力 / 掘壕 / 補給 */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="flex items-center justify-between bg-parchment-50/70 border border-parchment-300 rounded px-2 py-1">
            <span className="flex items-center gap-1 text-ink-600">
              <Footprints className="w-3 h-3" /> 行動點
            </span>
            <span className="font-mono font-bold">
              {unit.mp}/{unit.maxMp}
            </span>
          </div>
          <div className="flex items-center justify-between bg-parchment-50/70 border border-parchment-300 rounded px-2 py-1">
            <span className="flex items-center gap-1 text-ink-600">
              <Wrench className="w-3 h-3" /> 掘壕工事
            </span>
            <span className="font-mono font-bold">
              Lv.{unit.entrenchment}/3
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-parchment-50/70 border border-parchment-300 rounded px-2 py-1.5 text-[11px]">
          <span className="flex items-center gap-1 text-ink-700 font-medium">
            <Package className="w-3.5 h-3.5" /> 補給狀態
          </span>
          <span className="font-mono font-bold" style={{ color: supTier.color }}>
            {unit.supply}% · {supTier.label}（×{supTier.combatMult}）
          </span>
        </div>

        {/* 裝備齊裝率細項（HOI4 味） */}
        <div className="bg-parchment-50/70 border border-parchment-300 rounded p-2 space-y-1">
          <div className="flex justify-between text-[11px] font-medium">
            <span>武器裝備齊裝率</span>
            <span className="font-mono font-bold">{Math.round(unit.equipmentRatio * 100)}%</span>
          </div>
          <div className="grid grid-cols-3 gap-1 text-[10px] text-ink-600 font-mono">
            <div>步槍 {Math.round(unit.rifleRatio * 100)}%</div>
            <div>機槍 {Math.round(unit.mgRatio * 100)}%</div>
            <div>火砲 {Math.round(unit.artyRatio * 100)}%</div>
          </div>
        </div>

        {/* 指揮官卡片 */}
        <div className="bg-parchment-100 border border-brass/40 rounded p-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-900">
            <UserCheck className="w-3.5 h-3.5 text-brass-dark" />
            <span>{unit.commander.name}</span>
            <span className="font-normal text-ink-600">（{unit.commander.rank}）</span>
          </div>
          <div className="text-[11px] text-brass-dark font-medium mt-0.5">
            特質【{unit.commander.traitName}】：{unit.commander.traitDesc}
          </div>
        </div>

        {/* 玩家指令按鈕 */}
        {isRoc ? (
          <div className="space-y-1.5 pt-1 border-t border-parchment-300">
            <div className="text-[10px] text-ink-600">
              提示：點藍色光環據點移動；滑鼠移上紅色光環敵軍預覽戰損，點擊開戰。
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onFortify(unit.id)}
                disabled={!canFortify}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded text-xs font-medium bg-ink-800 hover:bg-ink-900 disabled:opacity-40 disabled:cursor-not-allowed text-parchment-50 transition cursor-pointer"
                title="消耗剩餘行動點，掘壕等級 +1（最高3級，每級防禦 +14%），組織度 +6"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>駐紮掘壕</span>
              </button>

              <button
                onClick={() => onRest(unit.id)}
                disabled={!canRest}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded text-xs font-medium bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed text-parchment-50 transition cursor-pointer"
                title={`回復 HP +15 / ORG +24（需補給 ≥25%、法幣 ${restCost.money}萬、軍火 ${restCost.ammo}、人力 ${restCost.manpower}）`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>休整補員</span>
              </button>
            </div>
            <div className="text-[10px] text-ink-600 font-mono text-center">
              補員耗費：{restCost.money}萬法幣 · {restCost.ammo}軍火 · {restCost.manpower}人力
            </div>
          </div>
        ) : (
          <div className="text-[11px] bg-ija/10 border border-ija/30 text-ija-dark rounded px-2 py-1.5">
            敵方部隊情報。若需進攻，請先點選相鄰的國軍單位。
          </div>
        )}

        {/* 簡史 */}
        <p className="text-[11px] leading-relaxed text-ink-700 border-t border-parchment-300 pt-2">
          {unit.historicalSummary}
        </p>
      </div>
    </aside>
  );
};
