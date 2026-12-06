export type Side = 'ROC' | 'IJA';

export type TerrainType =
  | 'city'
  | 'walled_town'
  | 'plains'
  | 'barracks'
  | 'hills'
  | 'mountain_pass'
  | 'port';

export type EdgeType = 'railway' | 'road' | 'mountain_pass';

export type MapLayer = 'terrain' | 'supply' | 'faction';

export type UnitCategory = 'infantry' | 'cavalry' | 'garrison' | 'mechanized';

export type FactionId =
  | 'roc_29th'
  | 'roc_central'
  | 'roc_northeast'
  | 'roc_security'
  | 'ija_garrison'
  | 'ija_kwantung'
  | 'ija_korea'
  | 'ija_mainland';

export type PolicySlot = 'military' | 'domestic' | 'diplomacy';

export interface TerrainInfo {
  id: TerrainType;
  name: string;
  defenseMult: number;
  description: string;
  badgeColor: string;
}

export interface MapNode {
  id: string;
  name: string;
  shortName: string;
  region: string;
  x: number;
  y: number;
  terrain: TerrainType;
  controller: Side;
  initialController: Side;
  vpValue: number;
  taxValue: number;
  foodValue: number;
  ammoValue: number;
  supplySource?: Side;
  historicalNote: string;
  labelOffset?: { dx: number; dy: number };
}

export interface MapEdge {
  id: string;
  from: string;
  to: string;
  type: EdgeType;
  crossesRiver?: boolean;
  damaged?: boolean;
  lineName?: string;
}

export interface Commander {
  name: string;
  rank: string;
  traitName: string;
  traitDesc: string;
  atkBonus: number; // e.g. 0.08 = +8%
  defBonus: number;
  orgBonus: number;
}

export interface Unit {
  id: string;
  name: string;
  shortCode: string;
  side: Side;
  faction: FactionId;
  category: UnitCategory;
  nodeId: string;
  hp: number;
  maxHp: number;
  manpowerPerHp: number; // e.g. 150 -> 100 HP = 15,000 men
  org: number;
  maxOrg: number;
  attack: number;
  defense: number;
  artillery: number; // 重武器/砲兵/航空支援係數 (0-12)
  mp: number;
  maxMp: number;
  entrenchment: number; // 0-3
  supply: number; // 0-100
  equipmentRatio: number; // 0.3-1.0 齊裝率
  rifleRatio: number;
  mgRatio: number;
  artyRatio: number;
  experience: number; // 0-5
  hasAttacked: boolean;
  hasActed: boolean;
  commander: Commander;
  historicalSummary: string;
}

export interface PolicyEffect {
  rocAtkMult?: number;
  rocDefMult?: number;
  rocRailSupplyBonus?: number; // 減少鐵路每跳補給衰減
  entrenchSpeedBonus?: number; // 駐紮額外掘壕
  moneyPerTurn?: number;
  cpiPerTurn?: number;
  foodPerTurn?: number;
  ammoPerTurn?: number;
  manpowerPerTurn?: number;
  willPerTurn?: number;
  loyaltyPerTurn?: number;
  intlPerTurn?: number;
  ijaMovePenalty?: boolean; // 焦土延緩
  reinforceCostMult?: number;
}

export interface PolicyCard {
  id: string;
  slot: PolicySlot;
  name: string;
  subtitle: string;
  description: string;
  pros: string[];
  cons: string[];
  effect: PolicyEffect;
}

export interface NationStats {
  money: number; // 法幣（萬元）
  cpi: number; // 物價通膨指數（1937.07 基準 = 100）
  food: number; // 糧食存量（公噸）
  ammo: number; // 軍火彈藥存量（單位）
  manpower: number; // 可動員預備兵員（人）
  warWill: number; // 抗戰意志／民心（0-100）
  factionLoyalty: number; // 第29軍與地方派系協調度（0-100）
  intlSupport: number; // 國際關注與外援值（0-100）
}

export interface EconomyDelta {
  taxIncome: number;
  upkeepCost: number;
  policyMoney: number;
  netMoney: number;
  printedMoney: number;
  cpiDelta: number;
  foodIncome: number;
  foodUpkeep: number;
  netFood: number;
  ammoIncome: number;
  netAmmo: number;
  willDelta: number;
  loyaltyDelta: number;
  intlDelta: number;
  starvation: boolean;
}

export interface EventChoiceEffect {
  money?: number;
  cpi?: number;
  food?: number;
  ammo?: number;
  manpower?: number;
  warWill?: number;
  factionLoyalty?: number;
  intlSupport?: number;
  spawnUnits?: Array<{ templateId: string; preferredNodes: string[] }>;
  damageEdges?: string[];
  buffSideOrg?: { side: Side; amount: number };
  setFlag?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  effectTags: string[];
  effect: EventChoiceEffect;
  logText: string;
}

export interface HistoricalEvent {
  id: string;
  triggerTurn: number;
  dateLabel: string;
  title: string;
  sourceTag: string;
  body: string;
  historicalContext: string;
  choices: EventChoice[];
  isUrgent?: boolean;
}

export interface CombatModifierItem {
  label: string;
  valueText: string;
  tone: 'pos' | 'neg' | 'neutral';
}

export interface CombatPreviewResult {
  attackerId: string;
  defenderId: string;
  fromNodeId: string;
  toNodeId: string;
  effAtk: number;
  effDef: number;
  ratio: number;
  expectedDefHpLoss: number;
  expectedDefOrgLoss: number;
  expectedAtkHpLoss: number;
  expectedAtkOrgLoss: number;
  defenderWillRetreat: boolean;
  defenderEncircled: boolean;
  crossesRiver: boolean;
  flankCount: number;
  atkModifiers: CombatModifierItem[];
  defModifiers: CombatModifierItem[];
  verdictLabel: string;
  verdictTone: 'advantage' | 'even' | 'risky' | 'disadvantage';
  ammoCost: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  dateLabel: string;
  type: 'combat' | 'event' | 'economy' | 'supply' | 'reinforcement' | 'system';
  text: string;
}

export interface SupplyMap {
  ROC: Record<string, { value: number; parent: string | null }>;
  IJA: Record<string, { value: number; parent: string | null }>;
}

export interface CampaignMetrics {
  rocManpowerLost: number;
  ijaManpowerLost: number;
  rocUnitsDestroyed: number;
  ijaUnitsDestroyed: number;
  beipingHeldTurns: number;
  tianjinHeldTurns: number;
  wanpingHeldTurns: number;
  nankouHeldTurns: number;
  battlesFought: number;
}

export interface VictoryEvaluation {
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  title: string;
  totalScore: number;
  breakdown: Array<{ label: string; score: number; maxScore: number; note: string }>;
  summary: string;
  reason: 'turn_limit' | 'roc_collapse' | 'ija_defeated';
}

export interface GameState {
  saveVersion: string;
  scenarioId: string;
  turn: number;
  maxTurns: number;
  daysPerTurn: number;
  startDateIso: string; // '1937-07-07'
  endlessMode: boolean;
  nodes: Record<string, MapNode>;
  edges: MapEdge[];
  units: Record<string, Unit>;
  stats: NationStats;
  lastEconomyDelta: EconomyDelta | null;
  supply: SupplyMap;
  activePolicies: Record<PolicySlot, string>;
  policyCooldown: number;
  selectedUnitId: string | null;
  selectedNodeId: string | null;
  mapLayer: MapLayer;
  pendingEventId: string | null;
  triggeredEventIds: string[];
  flags: Record<string, boolean>;
  logs: LogEntry[];
  metrics: CampaignMetrics;
  victory: VictoryEvaluation | null;
  soundEnabled: boolean;
  lastBattleFlashNodeId: string | null;
}

export type GameAction =
  | { type: 'SELECT_UNIT'; unitId: string | null }
  | { type: 'SELECT_NODE'; nodeId: string | null }
  | { type: 'MOVE_UNIT'; unitId: string; targetNodeId: string }
  | { type: 'ATTACK_UNIT'; attackerId: string; defenderId: string }
  | { type: 'FORTIFY_UNIT'; unitId: string }
  | { type: 'REST_UNIT'; unitId: string }
  | { type: 'EQUIP_POLICY'; slot: PolicySlot; policyId: string }
  | { type: 'RESOLVE_EVENT'; eventId: string; choiceId: string }
  | { type: 'END_TURN' }
  | { type: 'SET_MAP_LAYER'; layer: MapLayer }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'CONTINUE_ENDLESS' }
  | { type: 'RESET_GAME' }
  | { type: 'LOAD_STATE'; state: GameState };
