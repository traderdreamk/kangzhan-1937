import React from 'react';
import {
  BookOpen,
  Coins,
  Download,
  Flame,
  Globe,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  TrendingUp,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Crosshair,
} from 'lucide-react';
import { formatTurnDate } from '../engine/helpers';
import { getCpiTier } from '../engine/economy';
import { GameState } from '../types/game';

interface TopBarProps {
  state: GameState;
  onOpenPolicies: () => void;
  onOpenGuide: () => void;
  onToggleSound: () => void;
  onExportSave: () => void;
  onImportSave: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onReset: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  onOpenPolicies,
  onOpenGuide,
  onToggleSound,
  onExportSave,
  onImportSave,
  onReset,
}) => {
  const dateInfo = formatTurnDate(state.startDateIso, state.turn, state.daysPerTurn);
  const cpiTier = getCpiTier(state.stats.cpi);
  const d = state.lastEconomyDelta;

  const formatDelta = (val: number | undefined, invertColor = false) => {
    if (val === undefined || val === 0) return null;
    const isGood = invertColor ? val < 0 : val > 0;
    return (
      <span className={`ml-1 text-[10px] font-mono ${isGood ? 'text-emerald-300' : 'text-rose-300'}`}>
        {val > 0 ? `+${val}` : val}
      </span>
    );
  };

  return (
    <header className="dark-command-bar text-parchment-100 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 z-20 shrink-0 select-none">
      {/* 左側：標題與日期 */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 pr-3 border-r border-brass-dark/60">
          <div className="w-8 h-8 rounded bg-roc border border-brass-light/80 flex items-center justify-center font-serif font-black text-sm text-parchment-50 shadow">
            抗
          </div>
          <div className="leading-tight">
            <div className="font-serif font-bold text-sm tracking-wider text-parchment-50">
              山河鐵血 1937
              <span className="ml-1.5 text-[10px] font-sans font-normal px-1.5 py-0.5 rounded bg-brass-dark/50 text-parchment-200 border border-brass/40">
                v0.1.0
              </span>
            </div>
            <div className="text-[11px] text-parchment-300 font-mono">
              {dateInfo.rocLabel} · 第 {state.turn}
              {state.endlessMode ? ' 回合（無盡）' : ` / ${state.maxTurns} 回合`}
            </div>
          </div>
        </div>

        {/* 核心國家參數列 */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="法幣軍費（萬元）：用於部隊維持與休整補員，赤字將自動印鈔推升通膨"
          >
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-parchment-300 hidden xl:inline">法幣</span>
            <span className="font-mono font-semibold text-amber-200">{state.stats.money}萬</span>
            {formatDelta(d?.netMoney)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title={`物價通膨指數（基準100）：目前「${cpiTier.label}」，補員成本 ×${cpiTier.reinforceMult}`}
          >
            <TrendingUp
              className="w-3.5 h-3.5"
              style={{ color: state.stats.cpi > 160 ? '#f87171' : state.stats.cpi > 120 ? '#fbbf24' : '#6ee7b7' }}
            />
            <span className="text-parchment-300 hidden xl:inline">CPI</span>
            <span className="font-mono font-semibold">{state.stats.cpi}</span>
            {formatDelta(d?.cpiDelta, true)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="軍糧存量（公噸）：每回合按國軍兵力消耗，見底將重創士氣"
          >
            <Wheat className="w-3.5 h-3.5 text-yellow-200" />
            <span className="text-parchment-300 hidden xl:inline">糧食</span>
            <span className={`font-mono font-semibold ${state.stats.food < 80 ? 'text-rose-300' : ''}`}>
              {state.stats.food}
            </span>
            {formatDelta(d?.netFood)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="軍火彈藥庫存：主動進攻消耗 8、防禦消耗 3、補員消耗 12"
          >
            <Crosshair className="w-3.5 h-3.5 text-orange-300" />
            <span className="text-parchment-300 hidden xl:inline">軍火</span>
            <span className={`font-mono font-semibold ${state.stats.ammo < 25 ? 'text-rose-300' : ''}`}>
              {state.stats.ammo}
            </span>
            {formatDelta(d?.netAmmo)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="可動員預備役兵員（人）：休整補員時消耗"
          >
            <Users className="w-3.5 h-3.5 text-sky-300" />
            <span className="font-mono font-semibold">
              {(state.stats.manpower / 1000).toFixed(1)}k
            </span>
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="全國抗戰意志與民心（0–100）：影響國軍攻防修正與崩潰判定"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-parchment-300 hidden 2xl:inline">意志</span>
            <span className="font-mono font-semibold">{state.stats.warWill}%</span>
            {formatDelta(d?.willDelta)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="第29軍與地方派系協調度（0–100）：低於 55 會削弱第29軍主動進攻效率"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-indigo-300" />
            <span className="text-parchment-300 hidden 2xl:inline">協調</span>
            <span className={`font-mono font-semibold ${state.stats.factionLoyalty < 55 ? 'text-amber-300' : ''}`}>
              {state.stats.factionLoyalty}%
            </span>
            {formatDelta(d?.loyaltyDelta)}
          </div>

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
            title="國際關注與外援值（0–100）：每 25 點額外提供每回合軍火外購流入"
          >
            <Globe className="w-3.5 h-3.5 text-teal-300" />
            <span className="font-mono font-semibold">{state.stats.intlSupport}</span>
            {formatDelta(d?.intlDelta)}
          </div>
        </div>
      </div>

      {/* 右側：功能按鈕 */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenPolicies}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-brass/25 hover:bg-brass/40 text-amber-100 border border-brass-light/60 transition cursor-pointer"
          title="開啟統帥部政策卡槽（類似文明6政體卡片）"
        >
          <ScrollText className="w-3.5 h-3.5" />
          <span>政策卡</span>
          {state.policyCooldown > 0 && (
            <span className="text-[10px] font-mono bg-black/40 px-1 rounded">
              CD:{state.policyCooldown}
            </span>
          )}
        </button>

        <button
          onClick={onOpenGuide}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-white/10 hover:bg-white/20 text-parchment-100 border border-white/15 transition cursor-pointer"
          title="操作指南、文明6對照、戰鬥公式與開發路線圖"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">軍令手冊</span>
        </button>

        <button
          onClick={onExportSave}
          className="p-1.5 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-parchment-200 transition cursor-pointer"
          title="匯出 JSON 存檔"
        >
          <Download className="w-3.5 h-3.5" />
        </button>

        <label
          className="p-1.5 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-parchment-200 transition cursor-pointer"
          title="匯入 JSON 存檔"
        >
          <Upload className="w-3.5 h-3.5" />
          <input type="file" accept=".json" className="hidden" onChange={onImportSave} />
        </label>

        <button
          onClick={onToggleSound}
          className="p-1.5 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-parchment-200 transition cursor-pointer"
          title={state.soundEnabled ? '關閉音效' : '開啟音效'}
        >
          {state.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-parchment-400" />}
        </button>

        <button
          onClick={onReset}
          className="p-1.5 rounded bg-ija/30 hover:bg-ija/55 border border-ija-light/40 text-rose-100 transition cursor-pointer"
          title="重新開始劇本"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
