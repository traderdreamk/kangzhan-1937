import { EconomyDelta, GameState, NationStats } from '../types/game';
import { clamp, getCombinedPolicyEffects } from './helpers';

export function getCpiTier(cpi: number): {
  label: string;
  reinforceMult: number;
  willPenalty: number;
  loyaltyPenalty: number;
  color: string;
} {
  if (cpi <= 120) {
    return { label: '物價穩定', reinforceMult: 1.0, willPenalty: 0, loyaltyPenalty: 0, color: '#2f6f44' };
  }
  if (cpi <= 160) {
    return { label: '溫和通膨', reinforceMult: 1.2, willPenalty: 0, loyaltyPenalty: 0, color: '#9b7432' };
  }
  if (cpi <= 220) {
    return { label: '高通膨警戒', reinforceMult: 1.45, willPenalty: -1, loyaltyPenalty: 0, color: '#b85d19' };
  }
  return { label: '惡性通膨', reinforceMult: 1.8, willPenalty: -2, loyaltyPenalty: -1, color: '#8d2b24' };
}

export function getRestCost(state: GameState): {
  money: number;
  ammo: number;
  manpower: number;
} {
  const cpiMult = getCpiTier(state.stats.cpi).reinforceMult;
  const polEff = getCombinedPolicyEffects(state.activePolicies);
  const mult = Math.max(0.6, cpiMult + polEff.reinforceCostMult);
  return {
    money: Math.round(18 * mult),
    ammo: 12,
    manpower: 1100,
  };
}

export function settleTurnEconomy(state: GameState): {
  nextStats: NationStats;
  delta: EconomyDelta;
  notices: string[];
} {
  const pol = getCombinedPolicyEffects(state.activePolicies);
  const notices: string[] = [];

  let taxIncome = 0;
  let foodIncome = 0;
  let ammoIncome = 0;

  for (const node of Object.values(state.nodes)) {
    if (node.controller === 'ROC') {
      taxIncome += node.taxValue;
      foodIncome += node.foodValue;
      ammoIncome += node.ammoValue;
    }
  }

  // 通膨稀釋實質稅收效率（輕度折損）
  const taxEfficiency = clamp(100 / Math.pow(state.stats.cpi, 0.15) / 50, 0.65, 1.0);
  taxIncome = Math.round(taxIncome * taxEfficiency);

  const rocUnits = Object.values(state.units).filter((u) => u.side === 'ROC' && u.hp > 0);
  const cpiUpkeepMult = Math.pow(state.stats.cpi / 100, 0.45);
  const upkeepCost = Math.round(
    rocUnits.reduce((sum, u) => sum + 6 + (u.hp / 100) * 11, 0) * cpiUpkeepMult
  );
  const foodUpkeep = Math.round(
    rocUnits.reduce((sum, u) => sum + 16 + (u.hp / 100) * 16, 0)
  );

  // 國際關注度提供少量外購彈藥與財政挹注
  const intlAmmoBonus = Math.floor(state.stats.intlSupport / 25) * 2;
  const totalAmmoIncome = Math.round(ammoIncome * 0.6) + intlAmmoBonus + pol.ammoPerTurn;
  const totalFoodIncome = foodIncome + pol.foodPerTurn;

  let nextMoney = state.stats.money + taxIncome - upkeepCost + pol.moneyPerTurn;
  let printedMoney = 0;
  let extraCpiFromDeficit = 0;
  let extraWillFromDeficit = 0;

  if (nextMoney < 0) {
    printedMoney = Math.abs(nextMoney) + 20;
    nextMoney = 20;
    extraCpiFromDeficit = Math.max(2, Math.ceil(printedMoney / 16));
    extraWillFromDeficit = -1;
    notices.push(
      `【財政赤字】國庫見底，中央銀行緊急加印法幣 ${printedMoney} 萬元（CPI +${extraCpiFromDeficit}）。`
    );
  }

  const warInflation = 1; // 戰時基礎物價上行壓力
  const nextCpi = Math.max(100, state.stats.cpi + warInflation + pol.cpiPerTurn + extraCpiFromDeficit);
  const cpiTier = getCpiTier(nextCpi);

  let nextFood = state.stats.food + totalFoodIncome - foodUpkeep;
  let starvation = false;
  if (nextFood < 0) {
    nextFood = 0;
    starvation = true;
    notices.push('【軍糧告急】糧食庫存耗盡！前線各部士氣受損（組織度 -5，抗戰意志 -2）。');
  }

  const nextAmmo = Math.max(0, state.stats.ammo + totalAmmoIncome);
  const nextManpower = Math.max(0, state.stats.manpower + 800 + pol.manpowerPerTurn);

  const willDelta = pol.willPerTurn + cpiTier.willPenalty + extraWillFromDeficit + (starvation ? -2 : 0);
  const loyaltyDelta = pol.loyaltyPerTurn + cpiTier.loyaltyPenalty;
  const intlDelta = pol.intlPerTurn;

  const nextStats: NationStats = {
    money: Math.round(nextMoney),
    cpi: Math.round(nextCpi),
    food: Math.round(nextFood),
    ammo: Math.round(nextAmmo),
    manpower: Math.round(nextManpower),
    warWill: clamp(state.stats.warWill + willDelta, 0, 100),
    factionLoyalty: clamp(state.stats.factionLoyalty + loyaltyDelta, 0, 100),
    intlSupport: clamp(state.stats.intlSupport + intlDelta, 0, 100),
  };

  const delta: EconomyDelta = {
    taxIncome,
    upkeepCost,
    policyMoney: pol.moneyPerTurn,
    netMoney: taxIncome - upkeepCost + pol.moneyPerTurn,
    printedMoney,
    cpiDelta: nextStats.cpi - state.stats.cpi,
    foodIncome: totalFoodIncome,
    foodUpkeep,
    netFood: totalFoodIncome - foodUpkeep,
    ammoIncome: totalAmmoIncome,
    netAmmo: totalAmmoIncome,
    willDelta,
    loyaltyDelta,
    intlDelta,
    starvation,
  };

  return { nextStats, delta, notices };
}
