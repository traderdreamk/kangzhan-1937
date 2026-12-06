import { PolicyCard, PolicySlot } from '../types/game';

export const POLICY_SLOT_META: Record<
  PolicySlot,
  { name: string; color: string; hint: string }
> = {
  military: {
    name: '軍事方針',
    color: '#8d2b24',
    hint: '決定前線部隊攻守傾向、掘壕速度與補給調度',
  },
  domestic: {
    name: '內政經濟',
    color: '#9b7432',
    hint: '平衡法幣發行、物價通膨、糧食徵調與民心',
  },
  diplomacy: {
    name: '外交派系',
    color: '#284b7a',
    hint: '統籌國際聲援、外援採購與地方軍政協調',
  },
};

export const POLICY_CARDS: PolicyCard[] = [
  // === 軍事槽 ===
  {
    id: 'mil_hold_line',
    slot: 'military',
    name: '就地抵抗・寸土必爭',
    subtitle: '守土防禦令',
    description: '嚴令前線各部構築工事，以古城與河防消耗敵軍銳氣。',
    pros: ['國軍防禦力 +10%', '每回合抗戰意志 +1'],
    cons: ['國軍主動進攻力 -6%'],
    effect: {
      rocDefMult: 0.1,
      rocAtkMult: -0.06,
      willPerTurn: 1,
    },
  },
  {
    id: 'mil_night_raid',
    slot: 'military',
    name: '大刀夜襲・近戰突擊',
    subtitle: '西北軍傳統戰法',
    description: '發揮第 29 軍近距離白刃與夜戰優勢，抵銷日軍重砲火力差。',
    pros: ['國軍攻擊力 +12%'],
    cons: ['每回合軍火消耗 +8', '防禦力 -4%'],
    effect: {
      rocAtkMult: 0.12,
      rocDefMult: -0.04,
      ammoPerTurn: -8,
    },
  },
  {
    id: 'mil_rail_logistics',
    slot: 'military',
    name: '平漢線優先搶運',
    subtitle: '戰時鐵道管制',
    description: '徵用民車統一調度平漢、平綏鐵路，延長前線補給距離。',
    pros: ['鐵路補給衰減降低（10→6／站）', '每回合軍火 +10'],
    cons: ['每回合軍費支出 +18 萬'],
    effect: {
      rocRailSupplyBonus: 4,
      ammoPerTurn: 10,
      moneyPerTurn: -18,
    },
  },

  // === 內政槽 ===
  {
    id: 'dom_balanced_budget',
    slot: 'domestic',
    name: '穩健財政・常態徵稅',
    subtitle: '戰前財政延續',
    description: '避免過度濫發紙幣以穩定華北金融與商界信心。',
    pros: ['CPI 通膨每回合 -1（最低 100）', '每回合抗戰意志 +1'],
    cons: ['無額外軍費與糧食補助'],
    effect: {
      cpiPerTurn: -1,
      willPerTurn: 1,
    },
  },
  {
    id: 'dom_print_fabi',
    slot: 'domestic',
    name: '緊急增發法幣',
    subtitle: '戰時信用擴張',
    description: '以中央銀行增印法幣填補龐大軍費缺口，解燃眉之急。',
    pros: ['每回合軍費 +45 萬', '補員費用 -10%'],
    cons: ['CPI 通膨每回合 +5', '每回合抗戰意志 -1'],
    effect: {
      moneyPerTurn: 45,
      cpiPerTurn: 5,
      willPerTurn: -1,
      reinforceCostMult: -0.1,
    },
  },
  {
    id: 'dom_requisition',
    slot: 'domestic',
    name: '徵調民夫與軍糧',
    subtitle: '總動員徵集',
    description: '動員冀察鄉保協助搶修工事與徵集軍糧。',
    pros: ['每回合糧食 +55 噸', '每回合人力 +1,200', '駐紮掘壕 +1 額外進度'],
    cons: ['每回合抗戰意志 -2', '第29軍協調度 -1'],
    effect: {
      foodPerTurn: 55,
      manpowerPerTurn: 1200,
      entrenchSpeedBonus: 1,
      willPerTurn: -2,
      loyaltyPerTurn: -1,
    },
  },

  // === 外交槽 ===
  {
    id: 'dip_appease_29th',
    slot: 'diplomacy',
    name: '安撫冀察・充實軍餉',
    subtitle: '派系協調方針',
    description: '撥付特別協餉予第 29 軍，化解中央與地方軍政猜忌。',
    pros: ['每回合第29軍協調度 +3', '國軍防禦力 +4%'],
    cons: ['每回合軍費支出 +20 萬'],
    effect: {
      loyaltyPerTurn: 3,
      rocDefMult: 0.04,
      moneyPerTurn: -20,
    },
  },
  {
    id: 'dip_league_appeal',
    slot: 'diplomacy',
    name: '通電國際・申訴國聯',
    subtitle: '九國公約外交',
    description: '向英美蘇及國際聯盟揭露日軍挑釁，爭取道義與軍購空間。',
    pros: ['每回合國際關注 +3', '每回合軍火 +6（外購流入）'],
    cons: ['每回合軍費支出 +10 萬'],
    effect: {
      intlPerTurn: 3,
      ammoPerTurn: 6,
      moneyPerTurn: -10,
    },
  },
  {
    id: 'dip_united_front',
    slot: 'diplomacy',
    name: '號召全國・共赴國難',
    subtitle: '全民動員宣傳',
    description: '開放愛國輿論並凝聚各界捐輸，激發軍民長期抗戰決心。',
    pros: ['每回合抗戰意志 +2', '每回合人力 +900', '每回合軍費 +15 萬（愛國公債）'],
    cons: ['每回合國際關注 -1（激化日方反應）'],
    effect: {
      willPerTurn: 2,
      manpowerPerTurn: 900,
      moneyPerTurn: 15,
      intlPerTurn: -1,
    },
  },
];

export const POLICY_MAP: Record<string, PolicyCard> = Object.fromEntries(
  POLICY_CARDS.map((p) => [p.id, p])
);

export const DEFAULT_ACTIVE_POLICIES: Record<PolicySlot, string> = {
  military: 'mil_hold_line',
  domestic: 'dom_balanced_budget',
  diplomacy: 'dip_appease_29th',
};
