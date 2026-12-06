import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { CombatPreview } from './components/CombatPreview';
import { EventModal } from './components/EventModal';
import { GuideModal } from './components/GuideModal';
import { PolicyModal } from './components/PolicyModal';
import { RightSidebar } from './components/RightSidebar';
import { TitleOverlay } from './components/TitleOverlay';
import { TopBar } from './components/TopBar';
import { UnitPanel } from './components/UnitPanel';
import { VictoryModal } from './components/VictoryModal';
import { WarMap } from './components/WarMap';
import { EVENT_MAP } from './data/events';
import { warAudio } from './engine/audio';
import { calculateCombatPreview } from './engine/combat';
import { computeReachableMoves, getAttackableUnitIds } from './engine/movement';
import { createInitialState, gameReducer, SAVE_VERSION } from './engine/reducer';
import { GameState, PolicySlot, Unit } from './types/game';

const STORAGE_KEY = 'kangzhan_1937_autosave_v01';

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && parsed.saveVersion === SAVE_VERSION && parsed.nodes && parsed.units) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export default function App() {
  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadSavedState()));
  const [showTitle, setShowTitle] = useState<boolean>(true);
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);

  const [hoveredEnemyId, setHoveredEnemyId] = useState<string | null>(null);
  const [showPolicies, setShowPolicies] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // 自動存檔至 localStorage
  useEffect(() => {
    if (showTitle) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSavedExists(true);
    } catch {
      // ignore storage quota errors
    }
  }, [state, showTitle]);

  // 觸發新事件時播放電報音
  useEffect(() => {
    if (!showTitle && state.pendingEventId) {
      warAudio.playTelegraph(state.soundEnabled);
    }
  }, [state.pendingEventId, showTitle, state.soundEnabled]);

  const selectedUnit = state.selectedUnitId ? state.units[state.selectedUnitId] ?? null : null;

  const reachable = useMemo(() => {
    if (!selectedUnit || selectedUnit.side !== 'ROC') return {};
    return computeReachableMoves(selectedUnit, state.nodes, state.edges, state.units);
  }, [selectedUnit, state.nodes, state.edges, state.units]);

  const attackableIds = useMemo(() => {
    if (!selectedUnit || selectedUnit.side !== 'ROC') return [];
    return getAttackableUnitIds(selectedUnit, state.edges, state.units);
  }, [selectedUnit, state.edges, state.units]);

  const combatPreview = useMemo(() => {
    if (!selectedUnit || !hoveredEnemyId) return null;
    if (!attackableIds.includes(hoveredEnemyId)) return null;
    const enemy = state.units[hoveredEnemyId];
    if (!enemy) return null;
    return calculateCombatPreview(state, selectedUnit, enemy);
  }, [state, selectedUnit, hoveredEnemyId, attackableIds]);

  const pendingEvent = state.pendingEventId ? EVENT_MAP[state.pendingEventId] ?? null : null;

  // 鍵盤快捷鍵：Space 切換下一待命部隊 / Enter 結束回合 / Esc 關閉視窗
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showTitle) return;
      if (e.key === 'Escape') {
        setShowPolicies(false);
        setShowGuide(false);
        setHoveredEnemyId(null);
        return;
      }
      if (showPolicies || showGuide || state.pendingEventId || state.victory) return;

      if (e.key === ' ') {
        e.preventDefault();
        const idle = Object.values(state.units).filter(
          (u) => u.side === 'ROC' && u.hp > 0 && u.mp > 0 && !u.hasAttacked
        );
        if (idle.length === 0) return;
        const curIdx = idle.findIndex((u) => u.id === state.selectedUnitId);
        const next = idle[(curIdx + 1) % idle.length];
        warAudio.playClick(state.soundEnabled);
        dispatch({ type: 'SELECT_UNIT', unitId: next.id });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        warAudio.playTelegraph(state.soundEnabled);
        setHoveredEnemyId(null);
        dispatch({ type: 'END_TURN' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showTitle,
    showPolicies,
    showGuide,
    state.pendingEventId,
    state.victory,
    state.units,
    state.selectedUnitId,
    state.soundEnabled,
  ]);

  const handleClickNode = (nodeId: string) => {
    if (selectedUnit && selectedUnit.side === 'ROC' && reachable[nodeId]) {
      warAudio.playMarch(state.soundEnabled);
      setHoveredEnemyId(null);
      dispatch({ type: 'MOVE_UNIT', unitId: selectedUnit.id, targetNodeId: nodeId });
      return;
    }
    warAudio.playClick(state.soundEnabled);
    dispatch({ type: 'SELECT_NODE', nodeId });
  };

  const handleClickUnit = (unit: Unit) => {
    if (
      selectedUnit &&
      selectedUnit.side === 'ROC' &&
      unit.side === 'IJA' &&
      attackableIds.includes(unit.id)
    ) {
      warAudio.playArtillery(state.soundEnabled);
      setHoveredEnemyId(null);
      dispatch({ type: 'ATTACK_UNIT', attackerId: selectedUnit.id, defenderId: unit.id });
      return;
    }
    warAudio.playClick(state.soundEnabled);
    setHoveredEnemyId(null);
    dispatch({ type: 'SELECT_UNIT', unitId: unit.id });
  };

  const handleFortify = (unitId: string) => {
    warAudio.playClick(state.soundEnabled);
    dispatch({ type: 'FORTIFY_UNIT', unitId });
  };

  const handleRest = (unitId: string) => {
    warAudio.playClick(state.soundEnabled);
    dispatch({ type: 'REST_UNIT', unitId });
  };

  const handleEquipPolicy = (slot: PolicySlot, policyId: string) => {
    warAudio.playClick(state.soundEnabled);
    dispatch({ type: 'EQUIP_POLICY', slot, policyId });
  };

  const handleResolveEvent = (eventId: string, choiceId: string) => {
    warAudio.playClick(state.soundEnabled);
    dispatch({ type: 'RESOLVE_EVENT', eventId, choiceId });
  };

  const handleEndTurn = () => {
    warAudio.playTelegraph(state.soundEnabled);
    setHoveredEnemyId(null);
    dispatch({ type: 'END_TURN' });
  };

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kangzhan-1937-T${state.turn}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSave = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        if (parsed && parsed.nodes && parsed.units && parsed.stats) {
          dispatch({ type: 'LOAD_STATE', state: parsed });
          setShowTitle(false);
        } else {
          alert('存檔格式不符，請確認為《山河鐵血 1937》匯出的 JSON 檔。');
        }
      } catch {
        alert('讀取存檔失敗：JSON 格式錯誤。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (window.confirm('確定要放棄目前進度，重新從 1937 年 7 月 7 日開始嗎？')) {
      setHoveredEnemyId(null);
      dispatch({ type: 'RESET_GAME' });
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#1b1611]">
      <TopBar
        state={state}
        onOpenPolicies={() => setShowPolicies(true)}
        onOpenGuide={() => setShowGuide(true)}
        onToggleSound={() => dispatch({ type: 'TOGGLE_SOUND' })}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onReset={handleReset}
      />

      <main className="relative flex-1 flex min-h-0 overflow-hidden">
        {/* 中央作戰地圖 */}
        <WarMap
          state={state}
          reachable={reachable}
          attackableIds={attackableIds}
          hoveredEnemyId={hoveredEnemyId}
          onHoverEnemy={setHoveredEnemyId}
          onClickNode={handleClickNode}
          onClickUnit={handleClickUnit}
          onChangeLayer={(layer) => dispatch({ type: 'SET_MAP_LAYER', layer })}
        />

        {/* 左側浮動部隊資訊卡 */}
        {selectedUnit && (
          <div className="absolute top-14 left-3 z-20 hidden sm:block">
            <UnitPanel
              state={state}
              unit={selectedUnit}
              onFortify={handleFortify}
              onRest={handleRest}
              onClose={() => dispatch({ type: 'SELECT_UNIT', unitId: null })}
            />
          </div>
        )}

        {/* 文明6風格：懸停敵軍開戰前戰損預覽 */}
        {combatPreview && <CombatPreview state={state} preview={combatPreview} />}

        {/* 右側電報與回合控制欄 */}
        <RightSidebar
          state={state}
          onSelectUnit={(unitId) => {
            warAudio.playClick(state.soundEnabled);
            dispatch({ type: 'SELECT_UNIT', unitId });
          }}
          onEndTurn={handleEndTurn}
        />
      </main>

      {/* 彈出視窗 */}
      {showTitle && (
        <TitleOverlay
          hasSavedGame={savedExists}
          onStartNew={() => {
            dispatch({ type: 'RESET_GAME' });
            setShowTitle(false);
          }}
          onContinue={() => {
            const loaded = loadSavedState();
            if (loaded) dispatch({ type: 'LOAD_STATE', state: loaded });
            setShowTitle(false);
          }}
          onOpenGuide={() => setShowGuide(true)}
        />
      )}

      {!showTitle && pendingEvent && (
        <EventModal event={pendingEvent} onChoose={handleResolveEvent} />
      )}

      {showPolicies && (
        <PolicyModal
          state={state}
          onEquip={handleEquipPolicy}
          onClose={() => setShowPolicies(false)}
        />
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {!showTitle && state.victory && (
        <VictoryModal
          state={state}
          onContinueEndless={() => dispatch({ type: 'CONTINUE_ENDLESS' })}
          onReset={() => dispatch({ type: 'RESET_GAME' })}
        />
      )}
    </div>
  );
}
