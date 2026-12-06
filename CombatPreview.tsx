import React from 'react';
import { AlertTriangle, Swords } from 'lucide-react';
import { CombatPreviewResult, GameState } from '../types/game';

interface CombatPreviewProps {
  state: GameState;
  preview: CombatPreviewResult;
}

const TONE_BADGE: Record<CombatPreviewResult['verdictTone'], string> = {
  advantage: 'bg-emerald-700 text-emerald-50',
  even: 'bg-amber-700 text-amber-50',
  risky: 'bg-orange-700 text-orange-50',
  disadvantage: 'bg-rose-800 text-rose-50',
};

export const CombatPreview: React.FC<CombatPreviewProps> = ({ state, preview }) => {
  const atk = state.units[preview.attackerId];
  const def = state.units[preview.defenderId];
  if (!atk || !def) return null;
  const targetNode = state.nodes[preview.toNodeId];

  return (
    <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 z-30 w-[440px] max-w-[92vw] parchment-panel rounded-lg overflow-hidden shadow-2xl border-2 border-ink-800">
      {/* 標題列 */}
      <div className="bg-ink-900 text-parchment-50 px-3 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-serif font-bold">
          <Swords className="w-4 h-4 text-amber-300" />
          <span>戰損預覽：{targetNode.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-parchment-300">
            戰力比 {preview.ratio.toFixed(2)} : 1
          </span>
          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${TONE_BADGE[preview.verdictTone]}`}>
            {preview.verdictLabel}
          </span>
        </div>
      </div>

      {/* 雙方有效戰力與預期損耗 */}
      <div className="grid grid-cols-2 divide-x divide-parchment-300 p-2.5 text-xs">
        <div className="pr-2.5">
          <div className="flex justify-between items-baseline">
            <span className="font-bold text-roc truncate">{atk.shortCode}（我方）</span>
            <span className="font-mono font-black text-base text-roc">{preview.effAtk}</span>
          </div>
          <div className="text-[11px] font-mono text-rose-700 font-semibold mt-0.5">
            預計自損：-{preview.expectedAtkHpLoss} HP / -{preview.expectedAtkOrgLoss} ORG
          </div>
          <ul className="mt-1.5 space-y-0.5 text-[10px]">
            {preview.atkModifiers.slice(0, 6).map((m, i) => (
              <li key={i} className="flex justify-between gap-1">
                <span className="text-ink-700 truncate">{m.label}</span>
                <span
                  className={`font-mono font-bold shrink-0 ${
                    m.tone === 'pos' ? 'text-emerald-700' : m.tone === 'neg' ? 'text-rose-700' : 'text-ink-600'
                  }`}
                >
                  {m.valueText}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pl-2.5">
          <div className="flex justify-between items-baseline">
            <span className="font-bold text-ija truncate">{def.shortCode}（敵方）</span>
            <span className="font-mono font-black text-base text-ija">{preview.effDef}</span>
          </div>
          <div className="text-[11px] font-mono text-emerald-800 font-semibold mt-0.5">
            預計敵損：-{preview.expectedDefHpLoss} HP / -{preview.expectedDefOrgLoss} ORG
          </div>
          <ul className="mt-1.5 space-y-0.5 text-[10px]">
            {preview.defModifiers.slice(0, 6).map((m, i) => (
              <li key={i} className="flex justify-between gap-1">
                <span className="text-ink-700 truncate">{m.label}</span>
                <span
                  className={`font-mono font-bold shrink-0 ${
                    m.tone === 'pos' ? 'text-rose-700' : m.tone === 'neg' ? 'text-emerald-700' : 'text-ink-600'
                  }`}
                >
                  {m.valueText}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 底部戰術提示 */}
      <div className="bg-parchment-200/90 border-t border-parchment-300 px-3 py-1 flex items-center justify-between text-[10px] text-ink-800">
        <div className="flex items-center gap-2">
          <span>消耗軍火 -{preview.ammoCost}</span>
          {preview.defenderWillRetreat && (
            <span className="font-bold text-emerald-800">★ 預計擊潰並迫使敵軍撤退</span>
          )}
          {preview.defenderEncircled && (
            <span className="font-bold text-amber-800">★ 敵軍無退路</span>
          )}
          {preview.verdictTone === 'disadvantage' && (
            <span className="flex items-center gap-0.5 text-rose-800 font-bold">
              <AlertTriangle className="w-3 h-3" /> 建議改採掘壕或包夾
            </span>
          )}
        </div>
        <span className="font-semibold">點擊敵軍發動進攻（±6%波動）</span>
      </div>
    </div>
  );
};
