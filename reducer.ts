import { EVENT_MAP, HISTORICAL_EVENTS_1937 } from '../data/events';
import { DEFAULT_ACTIVE_POLICIES, POLICY_MAP } from '../data/policies';
import {
  INITIAL_EDGES_1937,
  INITIAL_NODES_1937,
  INITIAL_STATS_1937,
  INITIAL_UNITS_1937,
  REINFORCEMENT_TEMPLATES,
  SCENARIO_META,
} from '../data/scenario1937';
import {
  GameAction,
  GameState,
  LogEntry,
  MapNode,
  Side,
  Unit,
  VictoryEvaluation,
} from '../types/game';
import { runJapaneseAiTurn } from './ai';
import { calculateCombatPreview } from './combat';
import { getRestCost, settleTurnEconomy } from './economy';
import {
  clamp,
  findRetreatNode,
  formatTurnDate,
  getCombinedPolicyEffects,
  getUnitAtNode,
  getUnitManpower,
} from './helpers';
import { computeReachableMoves, getAttackableUnitIds } from './movement';
import { applySupplyToUnits, computeAllSupply, getSupplyTier } from './supply';

export const SAVE_VERSION = '0.1.0';

let logSeq = 1;
function makeLog(
  turn: number,
  startDateIso: string,
  daysPerTurn: number,
  type: LogEntry['type'],
  text: string
): LogEntry {
  const { shortLabel } = formatTurnDate(startDateIso, turn, daysPerTurn);
  return {
    id: `log_${turn}_${logSeq++}_${Math.random().toString(36).slice(2, 6)}`,
    turn,
    dateLabel: shortLabel,
    type,
    text,
  };
}

function appendLog(state: GameState, type: LogEntry['type'], text: string): GameState {
  const entry = makeLog(state.turn, state.startDateIso, state.daysPerTurn, type, text);
  return {
    ...state,
    logs: [entry, ...state.logs].slice(0, 120),
  };
}

export function createInitialState(): GameState {
  const nodes: Record<string, MapNode> = {};
  for (const n of INITIAL_NODES_1937) nodes[n.id] = { ...n };

  const units: Record<string, Unit> = {};
  for (const u of INITIAL_UNITS_1937) {
    units[u.id] = { ...u, commander: { ...u.commander } };
  }

  const edges = INITIAL_EDGES_1937.map((e) => ({ ...e }));
  const activePolicies = { ...DEFAULT_ACTIVE_POLICIES };
  const supply = computeAllSupply(nodes, edges, units, activePolicies, 1);
  const suppliedUnits = applySupplyToUnits(units, supply);

  const firstEvent = HISTORICAL_EVENTS_1937.find((e) => e.triggerTurn === 1);

  return {
    saveVersion: SAVE_VERSION,
    scenarioId: SCENARIO_META.id,
    turn: 1,
    maxTurns: SCENARIO_META.maxTurns,
    daysPerTurn: SCENARIO_META.daysPerTurn,
    startDateIso: SCENARIO_META.startDateIso,
    endlessMode: false,
    nodes,
    edges,
    units: suppliedUnits,
    stats: { ...INITIAL_STATS_1937 },
    lastEconomyDelta: null,
    supply,
    activePolicies,
    policyCooldown: 0,
    selectedUnitId: 'roc_219',
    selectedNodeId: 'wanping',
    mapLayer: 'terrain',
    pendingEventId: firstEvent ? firstEvent.id : null,
    triggeredEventIds: firstEvent ? [firstEvent.id] : [],
    flags: {},
    logs: [
      makeLog(
        1,
        SCENARIO_META.startDateIso,
        SCENARIO_META.daysPerTurn,
        'system',
        '民國26年7月7日夜，北平西南盧溝橋傳來密集槍聲。軍事委員會作戰室進入緊急戒備。'
      ),
    ],
    metrics: {
      rocManpowerLost: 0,
      ijaManpowerLost: 0,
      rocUnitsDestroyed: 0,
      ijaUnitsDestroyed: 0,
      beipingHeldTurns: 1,
      tianjinHeldTurns: 1,
      wanpingHeldTurns: 1,
      nankouHeldTurns: 1,
      battlesFought: 0,
    },
    victory: null,
    soundEnabled: true,
    lastBattleFlashNodeId: null,
  };
}

function spawnReinforcement(
  state: GameState,
  templateId: string,
  preferredNodes: string[]
): GameState {
  const tpl = REINFORCEMENT_TEMPLATES[templateId];
  if (!tpl || state.units[tpl.id]) return state;

  // 先找 preferredNodes 中己方控制且無人駐守的據點
  let chosen: string | undefined = preferredNodes.find(
    (nid) => state.nodes[nid]?.controller === tpl.side && !getUnitAtNode(state.units, nid)
  );
  // 若全滿，找任何己方空據點
  if (!chosen) {
    chosen = Object.values(state.nodes).find(
      (n) => n.controller === tpl.side && !getUnitAtNode(state.units, n.id)
    )?.id;
  }
  if (!chosen) {
    return appendLog(
      state,
      'reinforcement',
      `【增援延後】${tpl.name} 暫無空餘集結據點，改撥後備預備隊。`
    );
  }

  const newUnit: Unit = {
    ...tpl,
    commander: { ...tpl.commander },
    nodeId: chosen,
  };
  const nextUnits = { ...state.units, [newUnit.id]: newUnit };
  const nextSupply = computeAllSupply(state.nodes, state.edges, nextUnits, state.activePolicies, state.turn);
  const sideLabel = tpl.side === 'ROC' ? '我軍增援' : '敵軍增援';
  return appendLog(
    {
      ...state,
      units: applySupplyToUnits(nextUnits, nextSupply),
      supply: nextSupply,
    },
    'reinforcement',
    `【${sideLabel}】${tpl.name}（${tpl.commander.name}）已進駐 ${state.nodes[chosen].name}！`
  );
}

export function resolveCombat(
  state: GameState,
  attackerId: string,
  defenderId: string,
  varianceOverride?: number
): GameState {
  const attacker = state.units[attackerId];
  const defender = state.units[defenderId];
  if (!attacker || !defender || attacker.hp <= 0 || defender.hp <= 0) return state;

  const preview = calculateCombatPreview(state, attacker, defender);
  if (!preview) return state;

  const variance = varianceOverride ?? 0.94 + Math.random() * 0.12; // ±6% 小幅戰場波動
  const defHpLoss = clamp(Math.round(preview.expectedDefHpLoss * variance), 2, defender.hp);
  const defOrgLoss = clamp(Math.round(preview.expectedDefOrgLoss * variance), 3, defender.org);
  const atkHpLoss = clamp(
    Math.round(preview.expectedAtkHpLoss * (2 - variance)),
    1,
    attacker.hp
  );
  const atkOrgLoss = clamp(
    Math.round(preview.expectedAtkOrgLoss * (2 - variance)),
    3,
    attacker.org
  );

  const atkMenLost = Math.round(atkHpLoss * attacker.manpowerPerHp);
  const defMenLost = Math.round(defHpLoss * defender.manpowerPerHp);

  let nextAtk: Unit = {
    ...attacker,
    hp: attacker.hp - atkHpLoss,
    org: Math.max(0, attacker.org - atkOrgLoss),
    mp: 0,
    hasAttacked: true,
    hasActed: true,
    experience: Math.min(5, attacker.experience + (defHpLoss >= 18 ? 1 : 0)),
  };

  let nextDef: Unit = {
    ...defender,
    hp: defender.hp - defHpLoss,
    org: Math.max(0, defender.org - defOrgLoss),
    entrenchment: Math.max(0, defender.entrenchment - (attacker.artillery >= 8 ? 1 : 0)),
  };

  const nextUnits = { ...state.units };
  const nextNodes = { ...state.nodes };
  const targetNode = state.nodes[defender.nodeId];

  const metrics = {
    ...state.metrics,
    battlesFought: state.metrics.battlesFought + 1,
    rocManpowerLost:
      state.metrics.rocManpowerLost +
      (attacker.side === 'ROC' ? atkMenLost : defMenLost),
    ijaManpowerLost:
      state.metrics.ijaManpowerLost +
      (attacker.side === 'IJA' ? atkMenLost : defMenLost),
  };

  let nextWill = state.stats.warWill;
  let outcomeNote = '';

  if (nextDef.hp <= 0) {
    // 守軍覆滅
    delete nextUnits[defender.id];
    if (defender.side === 'ROC') {
      metrics.rocUnitsDestroyed += 1;
      nextWill = clamp(nextWill - 5, 0, 100);
    } else {
      metrics.ijaUnitsDestroyed += 1;
      nextWill = clamp(nextWill + 6, 0, 100);
    }
    if (nextAtk.hp > 0) {
      nextAtk = { ...nextAtk, nodeId: targetNode.id, entrenchment: 0 };
      nextNodes[targetNode.id] = { ...targetNode, controller: attacker.side };
      const capShift = targetNode.vpValue >= 5 ? 5 : targetNode.vpValue >= 3 ? 2 : 0;
      nextWill = clamp(nextWill + (attacker.side === 'ROC' ? capShift : -capShift), 0, 100);
      outcomeNote = `${defender.shortCode} 覆滅，${attacker.shortCode} 攻佔 ${targetNode.shortName}！`;
    } else {
      outcomeNote = `雙方同歸於盡於 ${targetNode.shortName}！`;
    }
  } else if (nextDef.org <= 0) {
    // 守軍組織度歸零 → 嘗試後撤
    const retreatId = findRetreatNode(
      defender,
      state.nodes,
      state.edges,
      state.units,
      state.supply[defender.side]
    );
    if (retreatId && nextAtk.hp > 0) {
      nextDef = {
        ...nextDef,
        nodeId: retreatId,
        org: 16,
        entrenchment: 0,
      };
      nextUnits[defender.id] = nextDef;
      nextAtk = { ...nextAtk, nodeId: targetNode.id, entrenchment: 0 };
      nextNodes[targetNode.id] = { ...targetNode, controller: attacker.side };
      outcomeNote = `${defender.shortCode} 崩潰退守 ${state.nodes[retreatId].shortName}，${attacker.shortCode} 奪下 ${targetNode.shortName}！`;
      const cityShift = targetNode.vpValue >= 5 ? 6 : targetNode.vpValue >= 3 ? 3 : 1;
      nextWill = clamp(nextWill + (attacker.side === 'ROC' ? cityShift : -cityShift), 0, 100);
    } else {
      // 被包圍無退路，額外重創
      const extraLoss = Math.min(nextDef.hp, 16);
      nextDef = { ...nextDef, hp: nextDef.hp - extraLoss, org: 8 };
      const extraMen = Math.round(extraLoss * defender.manpowerPerHp);
      if (defender.side === 'ROC') metrics.rocManpowerLost += extraMen;
      else metrics.ijaManpowerLost += extraMen;

      if (nextDef.hp <= 0) {
        delete nextUnits[defender.id];
        if (defender.side === 'ROC') metrics.rocUnitsDestroyed += 1;
        else metrics.ijaUnitsDestroyed += 1;
        if (nextAtk.hp > 0) {
          nextAtk = { ...nextAtk, nodeId: targetNode.id, entrenchment: 0 };
          nextNodes[targetNode.id] = { ...targetNode, controller: attacker.side };
        }
        outcomeNote = `${defender.shortCode} 遭圍殲於 ${targetNode.shortName}！`;
      } else {
        nextUnits[defender.id] = nextDef;
        outcomeNote = `${defender.shortCode} 退路斷絕仍死戰不退（額外損耗 ${extraLoss} HP）！`;
      }
    }
  } else {
    nextUnits[defender.id] = nextDef;
    outcomeNote = `${defender.shortCode} 堅守住 ${targetNode.shortName}。`;
  }

  if (nextAtk.hp <= 0) {
    delete nextUnits[attacker.id];
    if (attacker.side === 'ROC') metrics.rocUnitsDestroyed += 1;
    else metrics.ijaUnitsDestroyed += 1;
  } else {
    nextUnits[attacker.id] = nextAtk;
  }

  const nextAmmo = Math.max(
    0,
    state.stats.ammo - (attacker.side === 'ROC' ? 8 : 3)
  );

  const nextSupply = computeAllSupply(nextNodes, state.edges, nextUnits, state.activePolicies, state.turn);
  const finalUnits = applySupplyToUnits(nextUnits, nextSupply);

  const battleText = `【${targetNode.shortName}之戰】${attacker.shortCode} 進攻 ${defender.shortCode}（敵損 -${defHpLoss} HP / -${defOrgLoss} ORG；攻損 -${atkHpLoss} HP）→ ${outcomeNote}`;

  const nextSelectedUnit =
    state.selectedUnitId && finalUnits[state.selectedUnitId] ? state.selectedUnitId : null;

  return appendLog(
    {
      ...state,
      nodes: nextNodes,
      units: finalUnits,
      supply: nextSupply,
      stats: { ...state.stats, ammo: nextAmmo, warWill: nextWill },
      metrics,
      selectedUnitId: nextSelectedUnit,
      lastBattleFlashNodeId: targetNode.id,
    },
    'combat',
    battleText
  );
}

export function evaluateVictory(
  state: GameState,
  reason: VictoryEvaluation['reason']
): VictoryEvaluation {
  const rocNodes = Object.values(state.nodes).filter((n) => n.controller === 'ROC');
  const vpHeld = rocNodes.reduce((s, n) => s + n.vpValue, 0);
  const maxPossibleVp = 38;
  const territoryScore = clamp(Math.round((vpHeld / maxPossibleVp) * 35), 0, 35);

  const rocUnits = Object.values(state.units).filter((u) => u.side === 'ROC' && u.hp > 0);
  const avgHp =
    rocUnits.length > 0
      ? rocUnits.reduce((s, u) => s + u.hp, 0) / rocUnits.length
      : 0;
  const survivalScore = clamp(
    Math.round(rocUnits.length * 2.2 + (avgHp / 100) * 8),
    0,
    25
  );

  const attritionScore = clamp(
    Math.round(state.metrics.ijaManpowerLost / 650 + state.metrics.ijaUnitsDestroyed * 6),
    0,
    22
  );

  const stabilityScore = clamp(
    Math.round(
      (state.stats.warWill / 100) * 9 +
        (state.stats.factionLoyalty / 100) * 5 +
        clamp((180 - state.stats.cpi) / 80, 0, 1) * 4
    ),
    0,
    18
  );

  let totalScore = territoryScore + survivalScore + attritionScore + stabilityScore;
  if (reason === 'ija_defeated') totalScore = Math.max(92, totalScore);
  if (reason === 'roc_collapse') totalScore = Math.min(35, totalScore);

  let grade: VictoryEvaluation['grade'] = 'C';
  let title = '苦撐待變';
  let summary =
    '平津相繼告急，但你仍依託平漢線與燕山關隘保留了抗戰火種，與史實局勢相近。';

  if (totalScore >= 85) {
    grade = 'S';
    title = '力挽狂瀾・改寫華北';
    summary =
      '在火力與裝備懸殊下奇蹟般穩住平津與南口核心防線，並重創入關日軍銳氣，為全國長期抗戰爭取了極為寶貴的緩衝。';
  } else if (totalScore >= 70) {
    grade = 'A';
    title = '砥柱中流・以空間換時間';
    summary =
      '成功遲滯日軍推進並完整保存第29軍與中央軍骨幹，同時控制住後方通膨與士氣，表現明顯優於史實進度。';
  } else if (totalScore >= 54) {
    grade = 'B';
    title = '血戰周旋・保存火種';
    summary =
      '面對關東軍與本土師團夾擊，各部節節抵抗並守住主要後方支點，為接下來全國性長期消耗戰奠定基礎。';
  } else if (totalScore < 38) {
    grade = 'D';
    title = '防線瓦解・危機深重';
    summary =
      '華北主力與關鍵補給基地損失過重，抗戰意志或財政瀕臨崩潰。建議善用掘壕防禦、河川地形與及時撤退保兵。';
  }

  return {
    grade,
    title,
    totalScore,
    reason,
    summary,
    breakdown: [
      {
        label: '戰略要地堅守',
        score: territoryScore,
        maxScore: 35,
        note: `現控 ${rocNodes.length} 個據點（北平守 ${state.metrics.beipingHeldTurns * state.daysPerTurn} 日／天津 ${state.metrics.tianjinHeldTurns * state.daysPerTurn} 日）`,
      },
      {
        label: '有生力量保存',
        score: survivalScore,
        maxScore: 25,
        note: `存活 ${rocUnits.length} 支部隊，陣亡損失約 ${state.metrics.rocManpowerLost.toLocaleString()} 人`,
      },
      {
        label: '日軍消耗成果',
        score: attritionScore,
        maxScore: 22,
        note: `殲滅 ${state.metrics.ijaUnitsDestroyed} 部，累計殺傷約 ${state.metrics.ijaManpowerLost.toLocaleString()} 人`,
      },
      {
        label: '後方與財政穩定',
        score: stabilityScore,
        maxScore: 18,
        note: `意志 ${state.stats.warWill}%｜協調 ${state.stats.factionLoyalty}%｜CPI ${state.stats.cpi}`,
      },
    ],
  };
}

export function endTurn(state: GameState, deterministic = false): GameState {
  if (state.pendingEventId || state.victory) return state;

  let next: GameState = { ...state, lastBattleFlashNodeId: null };

  // 1. 執行日軍 AI 回合
  // 先回復日軍 MP 與基礎補給
  const resetIjaUnits: Record<string, Unit> = {};
  for (const [id, u] of Object.entries(next.units)) {
    if (u.side === 'IJA') {
      resetIjaUnits[id] = { ...u, mp: u.maxMp, hasAttacked: false, hasActed: false };
    } else {
      resetIjaUnits[id] = u;
    }
  }
  next = { ...next, units: resetIjaUnits };

  next = runJapaneseAiTurn(
    next,
    {
      executeAttack: (s, a, d, seed) => resolveCombat(s, a, d, seed),
      addLog: (s, t, txt) => appendLog(s, t, txt),
    },
    deterministic
  );

  // 2. 推進回合數
  const newTurn = next.turn + 1;
  next = { ...next, turn: newTurn };

  // 3. 結算經濟與通膨
  const econ = settleTurnEconomy(next);
  next = {
    ...next,
    stats: econ.nextStats,
    lastEconomyDelta: econ.delta,
  };
  for (const note of econ.notices) {
    next = appendLog(next, 'economy', note);
  }

  // 4. 重算雙方補給線
  const supply = computeAllSupply(next.nodes, next.edges, next.units, next.activePolicies, next.turn);
  const updatedUnits: Record<string, Unit> = {};
  const attritionWarnings: string[] = [];

  for (const [id, u] of Object.entries(next.units)) {
    const supVal = supply[u.side][u.nodeId]?.value ?? 0;
    const tier = getSupplyTier(supVal);
    let hp = u.hp;
    let org = u.org;

    if (tier.hpAttrition > 0) {
      hp = Math.max(8, hp - tier.hpAttrition); // 非戰鬥損耗不直接蒸發最後 8 HP，保留突圍希望
      if (u.side === 'ROC') {
        attritionWarnings.push(`${u.shortCode}（${next.nodes[u.nodeId].shortName}）補給${tier.label}`);
      }
    }

    org = clamp(org + tier.orgRecovery, 5, u.maxOrg);
    if (u.side === 'ROC' && econ.delta.starvation) {
      org = Math.max(5, org - 5);
    }

    updatedUnits[id] = {
      ...u,
      hp,
      org,
      supply: supVal,
      mp: u.side === 'ROC' ? u.maxMp : u.mp,
      hasAttacked: u.side === 'ROC' ? false : u.hasAttacked,
      hasActed: u.side === 'ROC' ? false : u.hasActed,
    };
  }

  next = {
    ...next,
    supply,
    units: updatedUnits,
    policyCooldown: Math.max(0, next.policyCooldown - 1),
  };

  if (attritionWarnings.length > 0) {
    next = appendLog(
      next,
      'supply',
      `【補給警報】${attritionWarnings.slice(0, 3).join('、')}，戰力與士氣受損！`
    );
  }

  // 5. 更新歷史堅守指標
  next = {
    ...next,
    metrics: {
      ...next.metrics,
      beipingHeldTurns:
        next.metrics.beipingHeldTurns + (next.nodes.beiping.controller === 'ROC' ? 1 : 0),
      tianjinHeldTurns:
        next.metrics.tianjinHeldTurns + (next.nodes.tianjin.controller === 'ROC' ? 1 : 0),
      wanpingHeldTurns:
        next.metrics.wanpingHeldTurns + (next.nodes.wanping.controller === 'ROC' ? 1 : 0),
      nankouHeldTurns:
        next.metrics.nankouHeldTurns + (next.nodes.nankou.controller === 'ROC' ? 1 : 0),
    },
  };

  // 6. 檢核勝敗條件
  const rocAlive = Object.values(next.units).filter((u) => u.side === 'ROC' && u.hp > 0).length;
  const ijaAlive = Object.values(next.units).filter((u) => u.side === 'IJA' && u.hp > 0).length;
  const rocSupplySources = Object.values(next.nodes).filter(
    (n) => n.supplySource === 'ROC' && n.controller === 'ROC'
  ).length;

  if (!next.endlessMode) {
    if (ijaAlive === 0) {
      next = { ...next, victory: evaluateVictory(next, 'ija_defeated') };
      return next;
    }
    if (rocAlive === 0 || (rocSupplySources === 0 && next.stats.warWill <= 15)) {
      next = { ...next, victory: evaluateVictory(next, 'roc_collapse') };
      return next;
    }
    if (newTurn > next.maxTurns) {
      next = { ...next, turn: next.maxTurns, victory: evaluateVictory(next, 'turn_limit') };
      return next;
    }
  }

  // 7. 檢核新回合歷史事件
  const dueEvent = HISTORICAL_EVENTS_1937.find(
    (e) => e.triggerTurn === newTurn && !next.triggeredEventIds.includes(e.id)
  );
  if (dueEvent) {
    next = {
      ...next,
      pendingEventId: dueEvent.id,
      triggeredEventIds: [...next.triggeredEventIds, dueEvent.id],
    };
  }

  return next;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SELECT_UNIT': {
      if (!action.unitId) return { ...state, selectedUnitId: null };
      const u = state.units[action.unitId];
      if (!u) return state;
      return { ...state, selectedUnitId: u.id, selectedNodeId: u.nodeId };
    }

    case 'SELECT_NODE': {
      if (!action.nodeId) return { ...state, selectedNodeId: null };
      const occ = getUnitAtNode(state.units, action.nodeId);
      return {
        ...state,
        selectedNodeId: action.nodeId,
        selectedUnitId: occ ? occ.id : state.selectedUnitId,
      };
    }

    case 'MOVE_UNIT': {
      const unit = state.units[action.unitId];
      if (!unit || unit.side !== 'ROC') return state;
      const reachable = computeReachableMoves(unit, state.nodes, state.edges, state.units);
      const move = reachable[action.targetNodeId];
      if (!move) return state;

      const destNode = state.nodes[action.targetNodeId];
      const remMp =
        move.entersZoc || move.capturesEmptyEnemyNode
          ? 0
          : Math.max(0, Math.round((unit.mp - move.cost) * 100) / 100);

      const nextNodes = {
        ...state.nodes,
        [destNode.id]: { ...destNode, controller: 'ROC' as Side },
      };
      const nextUnits = {
        ...state.units,
        [unit.id]: {
          ...unit,
          nodeId: destNode.id,
          mp: remMp,
          entrenchment: 0,
          hasActed: true,
        },
      };
      const nextSupply = computeAllSupply(nextNodes, state.edges, nextUnits, state.activePolicies, state.turn);
      let nextState: GameState = {
        ...state,
        nodes: nextNodes,
        units: applySupplyToUnits(nextUnits, nextSupply),
        supply: nextSupply,
        selectedNodeId: destNode.id,
        lastBattleFlashNodeId: null,
      };
      if (move.capturesEmptyEnemyNode) {
        nextState = appendLog(
          nextState,
          'combat',
          `【收復據點】我軍 ${unit.shortCode} 進駐並收復 ${destNode.name}！`
        );
      }
      return nextState;
    }

    case 'ATTACK_UNIT': {
      const attacker = state.units[action.attackerId];
      if (!attacker || attacker.side !== 'ROC') return state;
      const attackable = getAttackableUnitIds(attacker, state.edges, state.units);
      if (!attackable.includes(action.defenderId)) return state;
      return resolveCombat(state, action.attackerId, action.defenderId);
    }

    case 'FORTIFY_UNIT': {
      const unit = state.units[action.unitId];
      if (!unit || unit.side !== 'ROC' || unit.mp <= 0) return state;
      const pol = getCombinedPolicyEffects(state.activePolicies);
      const nextEnt = Math.min(3, unit.entrenchment + 1 + pol.entrenchSpeedBonus);
      const nextOrg = Math.min(unit.maxOrg, unit.org + 6);
      return appendLog(
        {
          ...state,
          units: {
            ...state.units,
            [unit.id]: {
              ...unit,
              entrenchment: nextEnt,
              org: nextOrg,
              mp: 0,
              hasActed: true,
            },
          },
        },
        'system',
        `【構築工事】${unit.shortCode} 於 ${state.nodes[unit.nodeId].shortName} 駐紮掘壕（工事 Lv.${nextEnt}，組織度 +6）。`
      );
    }

    case 'REST_UNIT': {
      const unit = state.units[action.unitId];
      if (!unit || unit.side !== 'ROC' || unit.mp <= 0 || unit.hasAttacked) return state;
      if (unit.supply < 25) return state;
      if (unit.hp >= unit.maxHp && unit.org >= unit.maxOrg) return state;

      const cost = getRestCost(state);
      if (
        state.stats.money < cost.money ||
        state.stats.ammo < cost.ammo ||
        state.stats.manpower < cost.manpower
      ) {
        return state;
      }

      const hpGain = Math.min(unit.maxHp - unit.hp, 15);
      const orgGain = Math.min(unit.maxOrg - unit.org, 24);
      const nextEquip = Math.min(0.95, Math.round((unit.equipmentRatio + 0.02) * 100) / 100);

      return appendLog(
        {
          ...state,
          stats: {
            ...state.stats,
            money: state.stats.money - cost.money,
            ammo: state.stats.ammo - cost.ammo,
            manpower: state.stats.manpower - cost.manpower,
          },
          units: {
            ...state.units,
            [unit.id]: {
              ...unit,
              hp: unit.hp + hpGain,
              org: unit.org + orgGain,
              equipmentRatio: nextEquip,
              mp: 0,
              hasActed: true,
            },
          },
        },
        'economy',
        `【休整補員】${unit.shortCode} 獲得整補（HP +${hpGain}、ORG +${orgGain}；耗費法幣 ${cost.money}萬、軍火 ${cost.ammo}）。`
      );
    }

    case 'EQUIP_POLICY': {
      if (state.policyCooldown > 0) return state;
      const card = POLICY_MAP[action.policyId];
      if (!card || card.slot !== action.slot) return state;
      if (state.activePolicies[action.slot] === action.policyId) return state;

      const nextPolicies = { ...state.activePolicies, [action.slot]: action.policyId };
      const nextSupply = computeAllSupply(state.nodes, state.edges, state.units, nextPolicies, state.turn);
      return appendLog(
        {
          ...state,
          activePolicies: nextPolicies,
          policyCooldown: 2,
          supply: nextSupply,
          units: applySupplyToUnits(state.units, nextSupply),
        },
        'system',
        `【統帥部政策】改採《${card.name}》（冷卻 2 回合）。`
      );
    }

    case 'RESOLVE_EVENT': {
      const evt = EVENT_MAP[action.eventId];
      if (!evt) return { ...state, pendingEventId: null };
      const choice = evt.choices.find((c) => c.id === action.choiceId);
      if (!choice) return state;

      const eff = choice.effect;
      let next: GameState = {
        ...state,
        pendingEventId: null,
        stats: {
          money: Math.max(0, state.stats.money + (eff.money ?? 0)),
          cpi: Math.max(95, state.stats.cpi + (eff.cpi ?? 0)),
          food: Math.max(0, state.stats.food + (eff.food ?? 0)),
          ammo: Math.max(0, state.stats.ammo + (eff.ammo ?? 0)),
          manpower: Math.max(0, state.stats.manpower + (eff.manpower ?? 0)),
          warWill: clamp(state.stats.warWill + (eff.warWill ?? 0), 0, 100),
          factionLoyalty: clamp(state.stats.factionLoyalty + (eff.factionLoyalty ?? 0), 0, 100),
          intlSupport: clamp(state.stats.intlSupport + (eff.intlSupport ?? 0), 0, 100),
        },
        flags: eff.setFlag ? { ...state.flags, [eff.setFlag]: true } : state.flags,
      };

      if (eff.damageEdges && eff.damageEdges.length > 0) {
        const dmgSet = new Set(eff.damageEdges);
        next = {
          ...next,
          edges: next.edges.map((e) => (dmgSet.has(e.id) ? { ...e, damaged: true } : e)),
        };
      }

      if (eff.buffSideOrg) {
        const { side, amount } = eff.buffSideOrg;
        const nextUnits: Record<string, Unit> = {};
        for (const [id, u] of Object.entries(next.units)) {
          nextUnits[id] =
            u.side === side ? { ...u, org: clamp(u.org + amount, 10, u.maxOrg) } : u;
        }
        next = { ...next, units: nextUnits };
      }

      next = appendLog(next, 'event', choice.logText);

      if (eff.spawnUnits) {
        for (const sp of eff.spawnUnits) {
          next = spawnReinforcement(next, sp.templateId, sp.preferredNodes);
        }
      }

      const nextSupply = computeAllSupply(next.nodes, next.edges, next.units, next.activePolicies, next.turn);
      next = {
        ...next,
        supply: nextSupply,
        units: applySupplyToUnits(next.units, nextSupply),
      };

      return next;
    }

    case 'END_TURN':
      return endTurn(state, false);

    case 'SET_MAP_LAYER':
      return { ...state, mapLayer: action.layer };

    case 'TOGGLE_SOUND':
      return { ...state, soundEnabled: !state.soundEnabled };

    case 'CONTINUE_ENDLESS':
      return appendLog(
        {
          ...state,
          victory: null,
          endlessMode: true,
          turn: state.turn + 1,
        },
        'system',
        '已切換至無盡推演模式，請繼續指揮華北戰局。'
      );

    case 'RESET_GAME':
      return createInitialState();

    case 'LOAD_STATE':
      return action.state;

    default:
      return state;
  }
}

export function getTotalSideManpower(units: Record<string, Unit>, side: Side): number {
  return Object.values(units)
    .filter((u) => u.side === side && u.hp > 0)
    .reduce((sum, u) => sum + getUnitManpower(u), 0);
}
