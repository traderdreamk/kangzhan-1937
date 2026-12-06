import React, { useState } from 'react';
import { Bell, ChevronRight, MapPin, Radio, SkipForward } from 'lucide-react';
import { TERRAIN_DATA } from '../data/terrain';
import { getSupplyTier } from '../engine/supply';
import { getTotalSideManpower } from '../engine/reducer';
import { GameState, LogEntry } from '../types/game';

interface RightSidebarProps {
  state: GameState;
  onSelectUnit: (unitId: string) => void;
  onEndTurn: () => void;
}

const LOG_STYLE: Record<LogEntry['type'], string> = {
  combat: 'border-l-ija text-ink-900 bg-rose-900/5',
  event: 'border-l-brass text-ink-900 bg-amber-700/10 font-medium',
  economy: 'border-l-emerald-700 text-ink-800 bg-emerald-900/5',
  supply: 'border-l-orange-700 text-orange-950 bg-orange-900/10',
  reinforcement: 'border-l-roc text-ink-900 bg-blue-900/10 font-medium',
  system: 'border-l-ink-500 text-ink-700',
};

export const RightSidebar: React.FC<RightSidebarProps> = ({
  state,
  onSelectUnit,
  onEndTurn,
}) => {
  const [tab, setTab] = useState<'log' | 'todo' | 'node'>('log');

  const idleUnits = Object.values(state.units).filter(
    (u) => u.side === 'ROC' && u.hp > 0 && u.mp > 0 && !u.hasAttacked
  );
  const selectedNode = state.selectedNodeId ? state.nodes[state.selectedNodeId] : null;

  const rocNodesCount = Object.values(state.nodes).filter((n) => n.controller === 'ROC').length;
  const totalNodesCount = Object.keys(state.nodes).length;
  const rocMen = getTotalSideManpower(state.units, 'ROC');
  const ijaMen = getTotalSideManpower(state.units, 'IJA');

  return (
    <aside className="w-[300px] lg:w-[320px] h-full bg-[#efe7d4] border-l border-[#b8a381] flex flex-col shrink-0 z-10 select-none">
      {/* 戰局簡報條 */}
      <div className="px-3 py-2 bg-[#e4d8bd] border-b border-[#b8a381] grid grid-cols-3 gap-1 text-center text-[11px]">
        <div>
          <div className="text-ink-600 text-[10px]">控制據點</div>
          <div className="font-mono font-bold text-roc">
            {rocNodesCount}/{totalNodesCount}
          </div>
        </div>
        <div>
          <div className="text-ink-600 text-[10px]">我軍現役</div>
          <div className="font-mono font-bold text-roc">{(rocMen / 1000).toFixed(1)}k</div>
        </div>
        <div>
          <div className="text-ink-600 text-[10px]">敵軍現役</div>
          <div className="font-mono font-bold text-ija">{(ijaMen / 1000).toFixed(1)}k</div>
        </div>
      </div>

      {/* 分頁列 */}
      <div className="grid grid-cols-3 border-b border-[#b8a381] text-xs font-medium bg-[#e9dec4]">
        <button
          onClick={() => setTab('log')}
          className={`py-2 flex items-center justify-center gap-1 border-b-2 transition cursor-pointer ${
            tab === 'log'
              ? 'border-ink-900 text-ink-900 bg-parchment-50'
              : 'border-transparent text-ink-600 hover:text-ink-900'
          }`}
        >
          <Radio className="w-3.5 h-3.5" /> 電報戰報
        </button>
        <button
          onClick={() => setTab('todo')}
          className={`py-2 flex items-center justify-center gap-1 border-b-2 transition cursor-pointer ${
            tab === 'todo'
              ? 'border-ink-900 text-ink-900 bg-parchment-50'
              : 'border-transparent text-ink-600 hover:text-ink-900'
          }`}
        >
          <Bell className="w-3.5 h-3.5" /> 待命
          {idleUnits.length > 0 && (
            <span className="text-[10px] font-mono bg-roc text-white px-1 rounded-full">
              {idleUnits.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('node')}
          className={`py-2 flex items-center justify-center gap-1 border-b-2 transition cursor-pointer ${
            tab === 'node'
              ? 'border-ink-900 text-ink-900 bg-parchment-50'
              : 'border-transparent text-ink-600 hover:text-ink-900'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> 據點情報
        </button>
      </div>

      {/* 分頁內容 */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 text-xs">
        {tab === 'log' && (
          <>
            {state.logs.map((entry) => (
              <div
                key={entry.id}
                className={`border-l-[3px] rounded-r px-2.5 py-1.5 text-[11px] leading-relaxed ${LOG_STYLE[entry.type]}`}
              >
                <div className="text-[10px] font-mono text-ink-500 mb-0.5">
                  T{entry.turn} · {entry.dateLabel}
                </div>
                <div>{entry.text}</div>
              </div>
            ))}
          </>
        )}

        {tab === 'todo' && (
          <div className="space-y-1.5">
            {idleUnits.length === 0 ? (
              <div className="text-center py-8 text-ink-600">
                所有國軍部隊本回合皆已下達指令，可按下方「結束回合」。
              </div>
            ) : (
              <>
                <div className="text-[11px] text-ink-600 px-1">
                  尚有 {idleUnits.length} 支部隊保留行動點（點選快速切換）：
                </div>
                {idleUnits.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => onSelectUnit(u.id)}
                    className={`w-full text-left px-2.5 py-2 rounded border flex items-center justify-between transition cursor-pointer ${
                      state.selectedUnitId === u.id
                        ? 'bg-roc/15 border-roc'
                        : 'bg-parchment-50 border-parchment-300 hover:bg-parchment-200/70'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-ink-900">{u.name}</div>
                      <div className="text-[10px] text-ink-600 font-mono">
                        {state.nodes[u.nodeId].shortName} · HP {u.hp} · ORG {u.org} · MP {u.mp}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-ink-500 shrink-0" />
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        {tab === 'node' && (
          <div>
            {!selectedNode ? (
              <div className="text-center py-8 text-ink-600">
                點擊地圖上任一據點即可檢視地形與產出。
              </div>
            ) : (
              <div className="space-y-2.5 p-1">
                <div className="border-b border-parchment-300 pb-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-serif font-bold text-base text-ink-900">
                      {selectedNode.name}
                    </h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded text-white ${
                        selectedNode.controller === 'ROC' ? 'bg-roc' : 'bg-ija'
                      }`}
                    >
                      {selectedNode.controller === 'ROC' ? '國軍控制' : '日軍佔領'}
                    </span>
                  </div>
                  <div className="text-[11px] text-ink-600 mt-0.5">
                    {selectedNode.region} · {TERRAIN_DATA[selectedNode.terrain].name}
                    （防禦 ×{TERRAIN_DATA[selectedNode.terrain].defenseMult}）
                  </div>
                </div>

                {selectedNode.supplySource && (
                  <div className="bg-amber-100 border border-brass/50 rounded px-2.5 py-1.5 text-[11px] font-medium text-ink-900">
                    ★ {selectedNode.supplySource === 'ROC' ? '國軍' : '日軍'}核心補給源（基礎補給 100%）
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="bg-parchment-50 border border-parchment-300 rounded px-2 py-1.5 flex justify-between">
                    <span className="text-ink-600">戰略分數</span>
                    <span className="font-mono font-bold">{selectedNode.vpValue} VP</span>
                  </div>
                  <div className="bg-parchment-50 border border-parchment-300 rounded px-2 py-1.5 flex justify-between">
                    <span className="text-ink-600">當前補給</span>
                    <span
                      className="font-mono font-bold"
                      style={{
                        color: getSupplyTier(
                          state.supply[selectedNode.controller][selectedNode.id]?.value ?? 0
                        ).color,
                      }}
                    >
                      {state.supply[selectedNode.controller][selectedNode.id]?.value ?? 0}%
                    </span>
                  </div>
                  <div className="bg-parchment-50 border border-parchment-300 rounded px-2 py-1.5 flex justify-between">
                    <span className="text-ink-600">稅收產出</span>
                    <span className="font-mono font-bold">+{selectedNode.taxValue}萬</span>
                  </div>
                  <div className="bg-parchment-50 border border-parchment-300 rounded px-2 py-1.5 flex justify-between">
                    <span className="text-ink-600">糧食／軍火</span>
                    <span className="font-mono font-bold">
                      +{selectedNode.foodValue} / +{selectedNode.ammoValue}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-ink-700 leading-relaxed bg-parchment-50/70 border border-parchment-300 rounded p-2">
                  <div className="font-bold text-ink-900 mb-0.5">地形效果</div>
                  {TERRAIN_DATA[selectedNode.terrain].description}
                </div>

                <div className="text-[11px] text-ink-700 leading-relaxed bg-parchment-100 border border-parchment-300 rounded p-2">
                  <div className="font-bold text-ink-900 mb-0.5">史實註記</div>
                  {selectedNode.historicalNote}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 底部：文明6風格大型「結束回合」鈕 */}
      <div className="p-3 bg-[#e2d5b7] border-t border-[#b8a381]">
        {idleUnits.length > 0 && (
          <button
            onClick={() => onSelectUnit(idleUnits[0].id)}
            className="w-full mb-1.5 py-1 rounded text-[11px] font-medium bg-parchment-50 hover:bg-white border border-roc/40 text-roc transition cursor-pointer"
          >
            定位下一支待命部隊（{idleUnits[0].shortCode} · 剩 {idleUnits.length} 隊）
          </button>
        )}
        <button
          onClick={onEndTurn}
          disabled={Boolean(state.pendingEventId || state.victory)}
          className="w-full py-2.5 px-4 rounded-md font-serif font-bold text-base tracking-widest bg-gradient-to-b from-roc-light to-roc-dark hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-parchment-50 border border-brass-light shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <SkipForward className="w-5 h-5" />
          <span>結束本回合</span>
        </button>
        <div className="text-[10px] text-center text-ink-600 mt-1">
          每回合推進 {state.daysPerTurn} 日 · 快捷鍵 Space 下一部隊 / Enter 結束回合
        </div>
      </div>
    </aside>
  );
};
