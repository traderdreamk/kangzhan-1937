import React from 'react';
import { Award, Play, RotateCcw } from 'lucide-react';
import { GameState } from '../types/game';

interface VictoryModalProps {
  state: GameState;
  onContinueEndless: () => void;
  onReset: () => void;
}

const GRADE_STYLE: Record<string, string> = {
  S: 'bg-amber-600 text-white border-amber-300',
  A: 'bg-emerald-700 text-white border-emerald-300',
  B: 'bg-roc text-white border-sky-300',
  C: 'bg-ink-700 text-white border-parchment-300',
  D: 'bg-ija text-white border-rose-300',
};

export const VictoryModal: React.FC<VictoryModalProps> = ({
  state,
  onContinueEndless,
  onReset,
}) => {
  const v = state.victory;
  if (!v) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl parchment-panel rounded-lg overflow-hidden shadow-2xl border-2 border-brass">
        <div className="dark-command-bar text-parchment-50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-amber-300" />
            <div>
              <div className="text-xs text-parchment-300 tracking-widest">
                序章結算｜1937 盧溝橋與平津危機
              </div>
              <h2 className="font-serif font-black text-xl mt-0.5">{v.title}</h2>
            </div>
          </div>
          <div
            className={`w-14 h-14 rounded-lg border-2 flex flex-col items-center justify-center font-serif font-black text-2xl shadow ${GRADE_STYLE[v.grade]}`}
          >
            {v.grade}
            <span className="text-[10px] font-mono font-normal">{v.totalScore}分</span>
          </div>
        </div>

        <div className="p-6 space-y-5 text-ink-900">
          <p className="text-sm leading-relaxed font-serif bg-parchment-50 border border-parchment-300 rounded p-3.5">
            {v.summary}
          </p>

          <div className="space-y-2.5">
            {v.breakdown.map((b, i) => (
              <div key={i} className="bg-parchment-50/80 border border-parchment-300 rounded p-3">
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>{b.label}</span>
                  <span className="font-mono text-roc">
                    {b.score} / {b.maxScore}
                  </span>
                </div>
                <div className="h-2 bg-ink-900/15 rounded overflow-hidden mb-1">
                  <div
                    className="h-full bg-brass"
                    style={{ width: `${(b.score / b.maxScore) * 100}%` }}
                  />
                </div>
                <div className="text-[11px] text-ink-600">{b.note}</div>
              </div>
            ))}
          </div>

          <div className="text-xs text-ink-700 bg-parchment-200/80 rounded p-3 border border-parchment-400">
            <span className="font-bold text-ink-900">史實對照參考：</span>
            1937年7月7日事變爆發 → 7月28日南苑陷落（第21日）→ 7月29日北平撤守（第22日）→
            7月30日天津失守（第23日）→ 8月26日南口撤防（第50日）。你本局北平堅守{' '}
            <strong className="font-mono">{state.metrics.beipingHeldTurns * state.daysPerTurn}</strong>{' '}
            日、宛平堅守{' '}
            <strong className="font-mono">{state.metrics.wanpingHeldTurns * state.daysPerTurn}</strong>{' '}
            日、累計爆發{' '}
            <strong className="font-mono">{state.metrics.battlesFought}</strong> 場交戰。
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 px-4 py-2 rounded border border-ink-700 bg-parchment-50 hover:bg-white text-ink-900 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> 重新挑戰本劇本
            </button>
            <button
              onClick={onContinueEndless}
              className="flex items-center gap-1.5 px-4 py-2 rounded bg-roc hover:bg-roc-light text-white text-xs font-bold shadow cursor-pointer"
            >
              <Play className="w-4 h-4" /> 進入無盡推演模式
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
