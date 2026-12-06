import { MapEdge, MapNode, PolicyEffect, PolicySlot, Side, Unit } from '../types/game';
import { POLICY_MAP } from '../data/policies';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatTurnDate(startDateIso: string, turn: number, daysPerTurn: number): {
  iso: string;
  rocLabel: string;
  shortLabel: string;
} {
  const [y, m, d] = startDateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + (turn - 1) * daysPerTurn));
  const yy = dt.getUTCFullYear();
  const mm = dt.getUTCMonth() + 1;
  const dd = dt.getUTCDate();
  const rocYear = yy - 1911;
  return {
    iso: `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
    rocLabel: `民國${rocYear}年${mm}月${dd}日`,
    shortLabel: `${yy}/${String(mm).padStart(2, '0')}/${String(dd).padStart(2, '0')}`,
  };
}

export function getEdgeBetween(edges: MapEdge[], a: string, b: string): MapEdge | undefined {
  return edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
}

export function getNeighborEntries(
  edges: MapEdge[],
  nodeId: string
): Array<{ neighborId: string; edge: MapEdge }> {
  const result: Array<{ neighborId: string; edge: MapEdge }> = [];
  for (const edge of edges) {
    if (edge.from === nodeId) result.push({ neighborId: edge.to, edge });
    else if (edge.to === nodeId) result.push({ neighborId: edge.from, edge });
  }
  return result;
}

export function getUnitAtNode(units: Record<string, Unit>, nodeId: string): Unit | undefined {
  return Object.values(units).find((u) => u.nodeId === nodeId && u.hp > 0);
}

export function isInEnemyZoc(
  nodeId: string,
  side: Side,
  edges: MapEdge[],
  units: Record<string, Unit>
): boolean {
  const neighbors = getNeighborEntries(edges, nodeId);
  return neighbors.some(({ neighborId }) => {
    const u = getUnitAtNode(units, neighborId);
    return u !== undefined && u.side !== side;
  });
}

export function countAdjacentEnemyUnits(
  nodeId: string,
  side: Side,
  edges: MapEdge[],
  units: Record<string, Unit>
): number {
  return getNeighborEntries(edges, nodeId).filter(({ neighborId }) => {
    const u = getUnitAtNode(units, neighborId);
    return u !== undefined && u.side !== side;
  }).length;
}

export function getCombinedPolicyEffects(
  activePolicies: Record<PolicySlot, string>
): Required<Omit<PolicyEffect, 'ijaMovePenalty'>> & { ijaMovePenalty: boolean } {
  const total = {
    rocAtkMult: 0,
    rocDefMult: 0,
    rocRailSupplyBonus: 0,
    entrenchSpeedBonus: 0,
    moneyPerTurn: 0,
    cpiPerTurn: 0,
    foodPerTurn: 0,
    ammoPerTurn: 0,
    manpowerPerTurn: 0,
    willPerTurn: 0,
    loyaltyPerTurn: 0,
    intlPerTurn: 0,
    reinforceCostMult: 0,
    ijaMovePenalty: false,
  };

  for (const id of Object.values(activePolicies)) {
    const card = POLICY_MAP[id];
    if (!card) continue;
    const e = card.effect;
    total.rocAtkMult += e.rocAtkMult ?? 0;
    total.rocDefMult += e.rocDefMult ?? 0;
    total.rocRailSupplyBonus += e.rocRailSupplyBonus ?? 0;
    total.entrenchSpeedBonus += e.entrenchSpeedBonus ?? 0;
    total.moneyPerTurn += e.moneyPerTurn ?? 0;
    total.cpiPerTurn += e.cpiPerTurn ?? 0;
    total.foodPerTurn += e.foodPerTurn ?? 0;
    total.ammoPerTurn += e.ammoPerTurn ?? 0;
    total.manpowerPerTurn += e.manpowerPerTurn ?? 0;
    total.willPerTurn += e.willPerTurn ?? 0;
    total.loyaltyPerTurn += e.loyaltyPerTurn ?? 0;
    total.intlPerTurn += e.intlPerTurn ?? 0;
    total.reinforceCostMult += e.reinforceCostMult ?? 0;
    if (e.ijaMovePenalty) total.ijaMovePenalty = true;
  }

  return total;
}

export function findRetreatNode(
  unit: Unit,
  nodes: Record<string, MapNode>,
  edges: MapEdge[],
  units: Record<string, Unit>,
  supplyValues: Record<string, { value: number; parent: string | null }>
): string | null {
  const candidates = getNeighborEntries(edges, unit.nodeId)
    .map(({ neighborId }) => nodes[neighborId])
    .filter((n): n is MapNode => {
      if (!n) return false;
      if (n.controller !== unit.side) return false;
      if (getUnitAtNode(units, n.id)) return false;
      return true;
    });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const supA = supplyValues[a.id]?.value ?? 0;
    const supB = supplyValues[b.id]?.value ?? 0;
    const zocA = isInEnemyZoc(a.id, unit.side, edges, units) ? -25 : 0;
    const zocB = isInEnemyZoc(b.id, unit.side, edges, units) ? -25 : 0;
    return supB + zocB - (supA + zocA);
  });

  return candidates[0].id;
}

export function getUnitManpower(unit: Unit): number {
  return Math.max(0, Math.round(unit.hp * unit.manpowerPerHp));
}
