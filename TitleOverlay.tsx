import React from 'react';
import { BookOpen, Play, RotateCcw } from 'lucide-react';
import { SCENARIO_META } from '../data/scenario1937';

interface TitleOverlayProps {
  hasSavedGame: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenGuide: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hasSavedGame,
  onStartNew,
  onContinue,
  onOpenGuide,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#1a140e]/92 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-lg overflow-hidden border-2 border-brass shadow-2xl bg-[#f3ead6] text-ink-900">
        <div className="bg-gradient-to-b from-[#2b2219] to-[#1c1610] text-parchment-50 px-8 py-8 text-center border-b-2 border-brass">
          <div className="inline-block text-[11px] font-mono tracking-[0.28em] text-amber-300/90 border border-brass/60 px-3 py-0.5 rounded-full mb-3">
            SHANHE 1937 · OPEN SOURCE · v0.1.0
          </div>
          <h1 className="font-serif font-black text-4xl tracking-[0.18em] text-parchment-50">
            山河鐵血 1937
          </h1>
          <p className="font-serif text-sm text-parchment-300 mt-2 tracking-widest">
            回合制中國抗日戰爭大戰略兵棋
          </p>
        </div>

        <div className="p-7 space-y-5">
          <div className="bg-parchment-200/75 border border-parchment-400 rounded-md p-4">
            <div className="text-[11px] font-bold text-brass-dark tracking-wider">
              當前可玩劇本（第一階段原型）
            </div>
            <div className="font-serif font-bold text-lg text-ink-900 mt-0.5">
              {SCENARIO_META.title}
            </div>
            <div className="text-xs font-mono text-ink-600 mt-0.5">
              {SCENARIO_META.period} · 每回合 3 日 · 共 20 回合（支援無盡模式）
            </div>
            <p className="text-xs text-ink-700 mt-2 leading-relaxed">
              民國二十六年七月七日夜，盧溝橋槍聲劃破華北。你將以軍事委員會統帥部身分，在重武器匱乏、派系協調不易與法幣通膨的夾縫中，運籌平津察保十八座戰略據點，撐過日軍駐屯軍、關東軍與朝鮮軍的連環猛攻。
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {hasSavedGame && (
              <button
                onClick={onContinue}
                className="w-full py-3 rounded-md bg-gradient-to-b from-roc-light to-roc-dark hover:brightness-110 text-parchment-50 font-serif font-bold text-base tracking-widest shadow flex items-center justify-center gap-2 border border-brass-light cursor-pointer"
              >
                <Play className="w-5 h-5" /> 繼續上次作戰存檔
              </button>
            )}
            <button
              onClick={onStartNew}
              className={`w-full py-3 rounded-md font-serif font-bold text-base tracking-widest flex items-center justify-center gap-2 transition cursor-pointer ${
                hasSavedGame
                  ? 'bg-parchment-50 hover:bg-white text-ink-900 border-2 border-ink-700'
                  : 'bg-gradient-to-b from-roc-light to-roc-dark hover:brightness-110 text-parchment-50 border border-brass-light shadow'
              }`}
            >
              {hasSavedGame ? <RotateCcw className="w-4 h-4" /> : <Play className="w-5 h-5" />}
              <span>{hasSavedGame ? '開啟全新戰局（1937/07/07）' : '進入統帥部作戰室'}</span>
            </button>
            <button
              onClick={onOpenGuide}
              className="w-full py-2 rounded-md bg-parchment-200 hover:bg-parchment-300/70 text-ink-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" /> 先閱讀新手指南（文明6玩家快速對照）
            </button>
          </div>

          <div className="text-[11px] text-center text-ink-600 pt-1">
            MIT 免費開源專案 · 史實考證與開發文件見專案 <code>docs/</code> 目錄
          </div>
        </div>
      </div>
    </div>
  );
};
