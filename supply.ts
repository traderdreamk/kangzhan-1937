import { EDGE_INFO } from '../data/terrain';
import { MapEdge, MapNode, PolicySlot, Side, SupplyMap, Unit } from '../types/game';
import {
  clamp,
  countAdjacentEnemyUnits,
  getCombinedPolicyEffects,
  getNeighborEntries,
  getUnitAtNode,
} from './helpers';

export interface SupplyTierInfo {
  label: string;
  combatMult: number;
  hpAttrition: number;
  orgRecovery: number;
  color: string;
}

export function getSupplyTier(value: number): SupplyTierInfo {
  if (value >= 80) {
    return { label: '充足', combatMult: 1.0, hpAttrition: 0, orgRecovery: 10, color: '#2f6f44' };
  }
  if (value >= 50) {
    return { label: '吃緊', combatMult: 0.85, hpAttrition: 0, orgRecovery: 5, color: '#9b7432' };
  }
  if (value >= 25) {
    return { label: '匱乏', combatMult: 0.68, hpAttrition: 3, orgRecovery: 0, color: '#b85d19' };
  }
  if (value >= 1) {
    return { label: '危急', combatMult: 0.5, hpAttrition: 6, orgRecovery: -5, color: '#9c2d24' };
  }
  return { label: '斷補孤軍', combatMult: 0.35, hpAttrition: 10, orgRecovery: -10, color: '#611410' };
}

function computeSideSupply(
  side: Side,
  nodes: Record<string, MapNode>,
  edges: MapEdge[],
  units: Record<string, Unit>,
  railBonus: number,
  turn: number
): Record<string, { value: number; parent: string | null }> {
  const best: Record<string, { value: number; parent: string | null }> = {};
  for (const id of Object.keys(nodes)) {
    best[id] = { value: 0, parent: null };
  }

  const visited = new Set<string>();
  const queue: Array<{ nodeId: string; value: number }> = [];

  for (const node of Object.values(nodes)) {
    if (node.supplySource === side && node.controller === side) {
      best[node.id] = { value: 100, parent: null };
      queue.push({ nodeId: node.id, value: 100 });
    }
  }

  // 史實規則：日軍豐台駐屯營區於戰前存有條約兵站糧彈，T1–T4 保底 65%、T5–T6 保底 48%；
  // T7（7月25日廊坊事件）起若未打通北寧線／通州連線，將真正陷入斷補。
  if (side === 'IJA' && nodes.fengtai?.controller === 'IJA' && turn <= 6) {
    const depotFloor = turn <= 4 ? 65 : 48;
    if (depotFloor > best.fengtai.value) {
      best.fengtai = { value: depotFloor, parent: null };
      queue.push({ nodeId: 'fengtai', value: depotFloor });
    }
  }

  while (queue.length > 0) {
    queue.sort((a, b) => b.value - a.value);
    const current = queue.shift()!;
    if (visited.has(current.nodeId)) continue;
    visited.add(current.nodeId);

    for (const { neighborId, edge } of getNeighborEntries(edges, current.nodeId)) {
      const targetNode = nodes[neighborId];
      if (!targetNode) continue;
      if (targetNode.controller !== side) continue;
      const occ = getUnitAtNode(units, neighborId);
      if (occ && occ.side !== side) continue;

      let decay = EDGE_INFO[edge.type].supplyDecay;
      if (edge.type === 'railway') {
        decay = Math.max(4, decay - railBonus);
      }
      if (edge.damaged) {
        decay += 18;
      }
      const enemyAround = countAdjacentEnemyUnits(neighborId, side, edges, units);
      if (enemyAround >= 2) {
        decay += 8;
      }

      const nextVal = clamp(current.value - decay, 0, 100);
      if (nextVal > best[neighborId].value) {
        best[neighborId] = { value: nextVal, parent: current.nodeId };
        queue.push({ nodeId: neighborId, value: nextVal });
      }
    }
  }

  return best;
}

export function computeAllSupply(
  nodes: Record<string, MapNode>,
  edges: MapEdge[],
  units: Record<string, Unit>,
  activePolicies: Record<PolicySlot, string>,
  turn = 1
): SupplyMap {
  const policyEff = getCombinedPolicyEffects(activePolicies);
  return {
    ROC: computeSideSupply('ROC', nodes, edges, units, policyEff.rocRailSupplyBonus, turn),
    IJA: computeSideSupply('IJA', nodes, edges, units, 0, turn),
  };
}

export function applySupplyToUnits(
  units: Record<string, Unit>,
  supply: SupplyMap
): Record<string, Unit> {
  const next: Record<string, Unit> = {};
  for (const [id, u] of Object.entries(units)) {
    const val = supply[u.side][u.nodeId]?.value ?? 0;
    next[id] = { ...u, supply: val };
  }
  return next;
}
