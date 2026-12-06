import { EDGE_INFO } from '../data/terrain';
import { MapEdge, MapNode, Unit } from '../types/game';
import { getNeighborEntries, getUnitAtNode, isInEnemyZoc } from './helpers';

export interface ReachableNode {
  nodeId: string;
  cost: number;
  entersZoc: boolean;
  path: string[];
  capturesEmptyEnemyNode: boolean;
}

export function getMoveCost(
  edge: MapEdge,
  fromNode: MapNode,
  toNode: MapNode,
  unit: Unit,
  edges: MapEdge[],
  units: Record<string, Unit>
): number {
  let cost = EDGE_INFO[edge.type].mpCost;
  if (
    edge.type === 'railway' &&
    !edge.damaged &&
    fromNode.controller === unit.side &&
    toNode.controller === unit.side &&
    !isInEnemyZoc(fromNode.id, unit.side, edges, units) &&
    !isInEnemyZoc(toNode.id, unit.side, edges, units)
  ) {
    cost = 0.75; // 己方安全鐵路快速調動
  }
  if (edge.damaged) {
    cost += 0.75;
  }
  if (edge.crossesRiver) {
    cost += 0.5;
  }
  return cost;
}

export function computeReachableMoves(
  unit: Unit,
  nodes: Record<string, MapNode>,
  edges: MapEdge[],
  units: Record<string, Unit>
): Record<string, ReachableNode> {
  const result: Record<string, ReachableNode> = {};
  if (unit.mp <= 0 || unit.hasAttacked || unit.hp <= 0) return result;

  const bestRemaining: Record<string, number> = { [unit.nodeId]: unit.mp };
  const queue: Array<{ nodeId: string; remMp: number; cost: number; path: string[]; stopped: boolean }> = [
    { nodeId: unit.nodeId, remMp: unit.mp, cost: 0, path: [unit.nodeId], stopped: false },
  ];

  while (queue.length > 0) {
    queue.sort((a, b) => b.remMp - a.remMp);
    const cur = queue.shift()!;
    if (cur.stopped) continue;

    const fromNode = nodes[cur.nodeId];
    for (const { neighborId, edge } of getNeighborEntries(edges, cur.nodeId)) {
      const toNode = nodes[neighborId];
      if (!toNode) continue;

      const occupant = getUnitAtNode(units, neighborId);
      if (occupant) continue; // v0.1 單一據點容納 1 支部隊

      const rawCost = getMoveCost(edge, fromNode, toNode, unit, edges, units);
      // 文明6友善規則：只要部隊為本回合尚未移動狀態（滿 MP 且起點出發），允許至少移動 1 個相鄰據點
      const isFirstStepFullMp = cur.nodeId === unit.nodeId && cur.remMp >= unit.maxMp - 0.01;
      const effectiveCost = isFirstStepFullMp && rawCost > cur.remMp ? cur.remMp : rawCost;

      if (effectiveCost > cur.remMp + 0.001) continue;

      const entersZoc = isInEnemyZoc(neighborId, unit.side, edges, units);
      const capturesEmpty = toNode.controller !== unit.side;
      const nextRem = entersZoc || capturesEmpty ? 0 : Math.max(0, cur.remMp - effectiveCost);
      const nextCost = cur.cost + effectiveCost;
      const nextPath = [...cur.path, neighborId];

      if (
        bestRemaining[neighborId] === undefined ||
        nextRem > bestRemaining[neighborId] + 0.001
      ) {
        bestRemaining[neighborId] = nextRem;
        result[neighborId] = {
          nodeId: neighborId,
          cost: Math.round(nextCost * 100) / 100,
          entersZoc,
          path: nextPath,
          capturesEmptyEnemyNode: capturesEmpty,
        };
        if (nextRem > 0.001) {
          queue.push({
            nodeId: neighborId,
            remMp: nextRem,
            cost: nextCost,
            path: nextPath,
            stopped: entersZoc || capturesEmpty,
          });
        }
      }
    }
  }

  return result;
}

export function getAttackableUnitIds(
  unit: Unit,
  edges: MapEdge[],
  units: Record<string, Unit>
): string[] {
  if (unit.hasAttacked || unit.mp < 0.99 || unit.hp <= 0 || unit.org < 12) return [];
  const targets: string[] = [];
  for (const { neighborId } of getNeighborEntries(edges, unit.nodeId)) {
    const occ = getUnitAtNode(units, neighborId);
    if (occ && occ.side !== unit.side && occ.hp > 0) {
      targets.push(occ.id);
    }
  }
  return targets;
}
