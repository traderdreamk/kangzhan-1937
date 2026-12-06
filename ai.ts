import { GameState, MapEdge, MapNode, Unit } from '../types/game';
import { calculateCombatPreview } from './combat';
import { clamp, getNeighborEntries, getUnitAtNode } from './helpers';
import { computeReachableMoves, getAttackableUnitIds } from './movement';
import { applySupplyToUnits, computeAllSupply } from './supply';

function bfsDistanceToTargets(
  startId: string,
  targetIds: Set<string>,
  nodes: Record<string, MapNode>,
  edges: MapEdge[]
): number {
  if (targetIds.has(startId)) return 0;
  const visited = new Set<string>([startId]);
  const queue: Array<{ id: string; dist: number }> = [{ id: startId, dist: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const { neighborId, edge } of getNeighborEntries(edges, cur.id)) {
      if (visited.has(neighborId) || !nodes[neighborId]) continue;
      const stepWeight = edge.type === 'railway' ? 1 : edge.type === 'road' ? 1.25 : 1.6;
      const nextDist = cur.dist + stepWeight;
      if (targetIds.has(neighborId)) return nextDist;
      visited.add(neighborId);
      queue.push({ id: neighborId, dist: nextDist });
    }
  }
  return 99;
}

export interface AiTurnCallbacks {
  executeAttack: (state: GameState, attackerId: string, defenderId: string, varianceSeed?: number) => GameState;
  addLog: (state: GameState, type: 'combat' | 'system', text: string) => GameState;
}

export function runJapaneseAiTurn(
  initialState: GameState,
  callbacks: AiTurnCallbacks,
  deterministic = false
): GameState {
  let state = initialState;

  // 開戰第 1-2 回合：史實上日軍也在等待關東軍與朝鮮軍增援，攻擊略為謹慎
  const earlyCautionPenalty = state.turn <= 2 ? 0.14 : 0;

  const ijaIds = Object.values(state.units)
    .filter((u) => u.side === 'IJA' && u.hp > 0)
    .sort((a, b) => b.attack - a.attack)
    .map((u) => u.id);

  // 優先戰略目標（未佔領的國軍高價值據點）
  const getStrategicTargets = (s: GameState): Set<string> => {
    const rocHigh = Object.values(s.nodes)
      .filter((n) => n.controller === 'ROC' && n.vpValue >= 3)
      .map((n) => n.id);
    if (rocHigh.length > 0) return new Set(rocHigh);
    return new Set(
      Object.values(s.nodes)
        .filter((n) => n.controller === 'ROC')
        .map((n) => n.id)
    );
  };

  for (const unitId of ijaIds) {
    const unit = state.units[unitId];
    if (!unit || unit.hp <= 0) continue;

    // 1. 若組織度或兵力過低，優先休整回復（或斷補時退回補給線）
    if (unit.org < 30 || unit.hp < 34) {
      if (unit.supply >= 40) {
        const updated: Unit = {
          ...unit,
          hp: clamp(unit.hp + 10, 0, unit.maxHp),
          org: clamp(unit.org + 22, 0, unit.maxOrg),
          mp: 0,
          hasActed: true,
        };
        state = { ...state, units: { ...state.units, [unit.id]: updated } };
        state = callbacks.addLog(
          state,
          'system',
          `【敵軍動向】日軍 ${unit.shortCode} 於 ${state.nodes[unit.nodeId].shortName} 就地整補。`
        );
        continue;
      } else {
        // 嘗試朝己方補給更高的相鄰空地撤退
        const moves = Object.values(computeReachableMoves(unit, state.nodes, state.edges, state.units));
        moves.sort(
          (a, b) =>
            (state.supply.IJA[b.nodeId]?.value ?? 0) - (state.supply.IJA[a.nodeId]?.value ?? 0)
        );
        if (moves.length > 0 && (state.supply.IJA[moves[0].nodeId]?.value ?? 0) > unit.supply) {
          const dest = moves[0].nodeId;
          state = moveAiUnit(state, unit.id, dest);
          continue;
        }
      }
    }

    // 2. 先檢查是否能直接佔領相鄰且無人防守的國軍高價值空城
    const movesBefore = Object.values(
      computeReachableMoves(unit, state.nodes, state.edges, state.units)
    );
    const freeCapture = movesBefore
      .filter((m) => state.nodes[m.nodeId].controller === 'ROC' && !getUnitAtNode(state.units, m.nodeId))
      .sort((a, b) => state.nodes[b.nodeId].vpValue - state.nodes[a.nodeId].vpValue)[0];

    // 3. 評估所有相鄰國軍攻擊機會
    const pickBestAttack = (s: GameState, u: Unit) => {
      const targetIds = getAttackableUnitIds(u, s.edges, s.units);
      let best: { defenderId: string; score: number; ratio: number } | null = null;
      for (const tid of targetIds) {
        const def = s.units[tid];
        if (!def) continue;
        const preview = calculateCombatPreview(s, u, def);
        if (!preview) continue;

        const targetNode = s.nodes[def.nodeId];
        let score =
          preview.expectedDefHpLoss +
          preview.expectedDefOrgLoss * 0.65 -
          preview.expectedAtkHpLoss * 1.15;

        if (targetNode.vpValue >= 4) score += 14;
        else if (targetNode.vpValue >= 3) score += 9;
        if (preview.defenderWillRetreat || def.hp - preview.expectedDefHpLoss <= 0) score += 18;
        if (preview.defenderEncircled) score += 12;
        if (u.supply < 40) score -= 12;

        // 保護補給源：塘沽守軍除非極有把握否則不輕離
        if (s.nodes[u.nodeId].supplySource === 'IJA' && preview.ratio < 1.35) {
          score -= 20;
        }

        const minRatio = 0.78 + earlyCautionPenalty;
        if (preview.ratio >= minRatio && score > 0) {
          if (!best || score > best.score) {
            best = { defenderId: tid, score, ratio: preview.ratio };
          }
        }
      }
      return best;
    };

    const attackChoice = pickBestAttack(state, unit);
    if (freeCapture && state.nodes[freeCapture.nodeId].vpValue >= 3 && !state.nodes[unit.nodeId].supplySource) {
      state = moveAiUnit(state, unit.id, freeCapture.nodeId);
      state = callbacks.addLog(
        state,
        'combat',
        `【據點失守】日軍 ${unit.shortCode} 趁虛進佔 ${state.nodes[freeCapture.nodeId].name}！`
      );
      continue;
    }

    if (attackChoice) {
      state = callbacks.executeAttack(
        state,
        unit.id,
        attackChoice.defenderId,
        deterministic ? 1.0 : undefined
      );
      continue;
    }

    // 4. 若無合適攻擊目標，沿鐵路／最短路徑向戰略目標推進（保留至少 1 隊若位於補給源且有威脅）
    const curNode = state.nodes[unit.nodeId];
    if (curNode.supplySource === 'IJA') {
      const ijaCount = Object.values(state.units).filter((u) => u.side === 'IJA' && u.hp > 0).length;
      if (ijaCount <= 5) {
        // 掘壕固守港口/關口
        state = fortifyAiUnit(state, unit.id);
        continue;
      }
    }

    if (freeCapture) {
      state = moveAiUnit(state, unit.id, freeCapture.nodeId);
      state = callbacks.addLog(
        state,
        'combat',
        `【據點失守】日軍 ${unit.shortCode} 佔領 ${state.nodes[freeCapture.nodeId].name}。`
      );
      continue;
    }

    const targets = getStrategicTargets(state);
    const curDist = bfsDistanceToTargets(unit.nodeId, targets, state.nodes, state.edges);
    if (movesBefore.length > 0 && targets.size > 0) {
      let bestMove: { nodeId: string; rank: number } | null = null;
      for (const m of movesBefore) {
        const d = bfsDistanceToTargets(m.nodeId, targets, state.nodes, state.edges);
        if (d < curDist - 0.05) {
          const sup = state.supply.IJA[m.nodeId]?.value ?? 0;
          const rank = (curDist - d) * 18 + sup * 0.15 + state.nodes[m.nodeId].vpValue * 2;
          if (!bestMove || rank > bestMove.rank) {
            bestMove = { nodeId: m.nodeId, rank };
          }
        }
      }
      if (bestMove) {
        state = moveAiUnit(state, unit.id, bestMove.nodeId);
        // 移動後若還有 MP 且可打，嘗試發動攻擊
        const movedUnit = state.units[unit.id];
        if (movedUnit && movedUnit.mp >= 1) {
          const followAtk = pickBestAttack(state, movedUnit);
          if (followAtk) {
            state = callbacks.executeAttack(
              state,
              unit.id,
              followAtk.defenderId,
              deterministic ? 1.0 : undefined
            );
          }
        }
        continue;
      }
    }

    // 5. 無路推進則掘壕待機
    state = fortifyAiUnit(state, unit.id);
  }

  return state;
}

function moveAiUnit(state: GameState, unitId: string, destNodeId: string): GameState {
  const unit = state.units[unitId];
  if (!unit) return state;
  const destNode = state.nodes[destNodeId];
  if (!destNode) return state;

  const wasRocKey = destNode.controller === 'ROC' && destNode.vpValue >= 3;
  const willDrop = destNode.controller === 'ROC' ? (destNode.vpValue >= 5 ? 6 : wasRocKey ? 3 : 1) : 0;
  const nextNodes = {
    ...state.nodes,
    [destNodeId]: { ...destNode, controller: 'IJA' as const },
  };
  const nextUnits = {
    ...state.units,
    [unitId]: {
      ...unit,
      nodeId: destNodeId,
      mp: Math.max(0, unit.mp - 1),
      entrenchment: 0,
      hasActed: true,
    },
  };
  const nextSupply = computeAllSupply(nextNodes, state.edges, nextUnits, state.activePolicies, state.turn);
  return {
    ...state,
    nodes: nextNodes,
    units: applySupplyToUnits(nextUnits, nextSupply),
    stats: willDrop > 0 ? { ...state.stats, warWill: clamp(state.stats.warWill - willDrop, 0, 100) } : state.stats,
    supply: nextSupply,
  };
}

function fortifyAiUnit(state: GameState, unitId: string): GameState {
  const unit = state.units[unitId];
  if (!unit) return state;
  return {
    ...state,
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        entrenchment: Math.min(3, unit.entrenchment + 1),
        mp: 0,
        hasActed: true,
      },
    },
  };
}
