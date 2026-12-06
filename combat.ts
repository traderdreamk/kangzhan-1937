import { TERRAIN_DATA } from '../data/terrain';
import {
  CombatModifierItem,
  CombatPreviewResult,
  GameState,
  Unit,
} from '../types/game';
import {
  clamp,
  findRetreatNode,
  getCombinedPolicyEffects,
  getEdgeBetween,
  getNeighborEntries,
  getUnitAtNode,
} from './helpers';
import { getSupplyTier } from './supply';

function pct(mult: number): string {
  const diff = Math.round((mult - 1) * 100);
  if (diff === 0) return '±0%';
  return diff > 0 ? `+${diff}%` : `${diff}%`;
}

export function calculateCombatPreview(
  state: GameState,
  attacker: Unit,
  defender: Unit
): CombatPreviewResult | null {
  const edge = getEdgeBetween(state.edges, attacker.nodeId, defender.nodeId);
  if (!edge) return null;

  const defNode = state.nodes[defender.nodeId];
  const terrain = TERRAIN_DATA[defNode.terrain];
  const policyEff = getCombinedPolicyEffects(state.activePolicies);

  const atkModifiers: CombatModifierItem[] = [];
  const defModifiers: CombatModifierItem[] = [];

  // === 攻方有效戰力 ===
  let effAtk = attacker.attack;
  const atkHpFactor = 0.35 + 0.65 * (attacker.hp / attacker.maxHp);
  effAtk *= atkHpFactor;
  if (attacker.hp < 95) {
    atkModifiers.push({
      label: `兵力狀態 (${attacker.hp}%)`,
      valueText: pct(atkHpFactor),
      tone: 'neg',
    });
  }

  const atkOrgFactor = 0.45 + 0.55 * (attacker.org / attacker.maxOrg);
  effAtk *= atkOrgFactor;
  if (attacker.org < 90) {
    atkModifiers.push({
      label: `組織度 (${attacker.org}/${attacker.maxOrg})`,
      valueText: pct(atkOrgFactor),
      tone: 'neg',
    });
  }

  const atkEquipFactor = 0.5 + 0.5 * attacker.equipmentRatio;
  effAtk *= atkEquipFactor;
  atkModifiers.push({
    label: `裝備齊裝 (${Math.round(attacker.equipmentRatio * 100)}%)`,
    valueText: pct(atkEquipFactor),
    tone: attacker.equipmentRatio >= 0.9 ? 'pos' : 'neg',
  });

  const atkSupplyTier = getSupplyTier(attacker.supply);
  effAtk *= atkSupplyTier.combatMult;
  if (atkSupplyTier.combatMult < 1) {
    atkModifiers.push({
      label: `補給${atkSupplyTier.label} (${attacker.supply}%)`,
      valueText: pct(atkSupplyTier.combatMult),
      tone: 'neg',
    });
  }

  const crossesRiver = Boolean(edge.crossesRiver);
  if (crossesRiver) {
    effAtk *= 0.78;
    atkModifiers.push({ label: '跨河強攻', valueText: '-22%', tone: 'neg' });
  }

  // 包夾加成（除攻方自身外，有多少友軍相鄰於守軍）
  const flankCount = getNeighborEntries(state.edges, defender.nodeId).filter(({ neighborId }) => {
    if (neighborId === attacker.nodeId) return false;
    const u = getUnitAtNode(state.units, neighborId);
    return u !== undefined && u.side === attacker.side;
  }).length;
  if (flankCount > 0) {
    const flankMult = 1 + Math.min(3, flankCount) * 0.12;
    effAtk *= flankMult;
    atkModifiers.push({
      label: `多面包夾 ×${Math.min(3, flankCount)}`,
      valueText: pct(flankMult),
      tone: 'pos',
    });
  }

  // 砲兵/重武器差
  const artyDiff = attacker.artillery - defender.artillery;
  if (artyDiff !== 0) {
    const artyMult = clamp(1 + artyDiff * 0.04, 0.85, 1.4);
    effAtk *= artyMult;
    atkModifiers.push({
      label: `重武器火力差 (${artyDiff > 0 ? `+${artyDiff}` : artyDiff})`,
      valueText: pct(artyMult),
      tone: artyDiff > 0 ? 'pos' : 'neg',
    });
  }

  // 經驗與將領
  if (attacker.experience > 0) {
    const expMult = 1 + attacker.experience * 0.04;
    effAtk *= expMult;
    atkModifiers.push({
      label: `老兵訓練 Lv.${attacker.experience}`,
      valueText: pct(expMult),
      tone: 'pos',
    });
  }
  if (attacker.commander.atkBonus !== 0) {
    const cmdMult = 1 + attacker.commander.atkBonus;
    effAtk *= cmdMult;
    atkModifiers.push({
      label: `${attacker.commander.name}「${attacker.commander.traitName}」`,
      valueText: pct(cmdMult),
      tone: 'pos',
    });
  }

  // 政策、意志與協調度（國軍專屬連動）
  if (attacker.side === 'ROC') {
    if (policyEff.rocAtkMult !== 0) {
      const pm = 1 + policyEff.rocAtkMult;
      effAtk *= pm;
      atkModifiers.push({
        label: '統帥部軍事方針',
        valueText: pct(pm),
        tone: policyEff.rocAtkMult > 0 ? 'pos' : 'neg',
      });
    }
    const willMod = clamp((state.stats.warWill - 50) * 0.0025, -0.1, 0.1);
    if (Math.abs(willMod) >= 0.01) {
      effAtk *= 1 + willMod;
      atkModifiers.push({
        label: `抗戰意志 (${state.stats.warWill})`,
        valueText: pct(1 + willMod),
        tone: willMod > 0 ? 'pos' : 'neg',
      });
    }
    if (attacker.faction === 'roc_29th' && state.stats.factionLoyalty < 55) {
      const lMod = clamp((state.stats.factionLoyalty - 55) * 0.003, -0.12, 0);
      effAtk *= 1 + lMod;
      atkModifiers.push({
        label: `派系協調偏低 (${state.stats.factionLoyalty})`,
        valueText: pct(1 + lMod),
        tone: 'neg',
      });
    }
    if (state.stats.ammo < 10) {
      effAtk *= 0.72;
      atkModifiers.push({ label: '彈藥見底懲罰', valueText: '-28%', tone: 'neg' });
    }
  }

  // === 守方有效戰力 ===
  let effDef = defender.defense;
  const defHpFactor = 0.35 + 0.65 * (defender.hp / defender.maxHp);
  effDef *= defHpFactor;
  if (defender.hp < 95) {
    defModifiers.push({
      label: `兵力狀態 (${defender.hp}%)`,
      valueText: pct(defHpFactor),
      tone: 'neg',
    });
  }

  const defOrgFactor = 0.45 + 0.55 * (defender.org / defender.maxOrg);
  effDef *= defOrgFactor;
  if (defender.org < 90) {
    defModifiers.push({
      label: `組織度 (${defender.org}/${defender.maxOrg})`,
      valueText: pct(defOrgFactor),
      tone: 'neg',
    });
  }

  const defEquipFactor = 0.5 + 0.5 * defender.equipmentRatio;
  effDef *= defEquipFactor;
  defModifiers.push({
    label: `裝備齊裝 (${Math.round(defender.equipmentRatio * 100)}%)`,
    valueText: pct(defEquipFactor),
    tone: defender.equipmentRatio >= 0.9 ? 'pos' : 'neg',
  });

  const defSupplyTier = getSupplyTier(defender.supply);
  effDef *= defSupplyTier.combatMult;
  if (defSupplyTier.combatMult < 1) {
    defModifiers.push({
      label: `補給${defSupplyTier.label} (${defender.supply}%)`,
      valueText: pct(defSupplyTier.combatMult),
      tone: 'neg',
    });
  }

  if (terrain.defenseMult !== 1) {
    effDef *= terrain.defenseMult;
    defModifiers.push({
      label: `地形：${terrain.name}`,
      valueText: pct(terrain.defenseMult),
      tone: 'pos',
    });
  }

  if (defender.entrenchment > 0) {
    const entMult = 1 + defender.entrenchment * 0.14;
    effDef *= entMult;
    defModifiers.push({
      label: `掘壕工事 Lv.${defender.entrenchment}`,
      valueText: pct(entMult),
      tone: 'pos',
    });
  }

  const retreatNode = findRetreatNode(
    defender,
    state.nodes,
    state.edges,
    state.units,
    state.supply[defender.side]
  );
  const defenderEncircled = retreatNode === null;
  if (defenderEncircled) {
    effDef *= 0.78;
    defModifiers.push({ label: '無路可退（受包圍）', valueText: '-22%', tone: 'neg' });
  }

  if (defender.experience > 0) {
    const expMult = 1 + defender.experience * 0.04;
    effDef *= expMult;
    defModifiers.push({
      label: `老兵訓練 Lv.${defender.experience}`,
      valueText: pct(expMult),
      tone: 'pos',
    });
  }
  if (defender.commander.defBonus !== 0) {
    const cmdMult = 1 + defender.commander.defBonus;
    effDef *= cmdMult;
    defModifiers.push({
      label: `${defender.commander.name}「${defender.commander.traitName}」`,
      valueText: pct(cmdMult),
      tone: 'pos',
    });
  }

  if (defender.side === 'ROC') {
    if (policyEff.rocDefMult !== 0) {
      const pm = 1 + policyEff.rocDefMult;
      effDef *= pm;
      defModifiers.push({
        label: '統帥部防禦方針',
        valueText: pct(pm),
        tone: policyEff.rocDefMult > 0 ? 'pos' : 'neg',
      });
    }
    const willMod = clamp((state.stats.warWill - 50) * 0.0025, -0.1, 0.1);
    if (Math.abs(willMod) >= 0.01) {
      effDef *= 1 + willMod;
      defModifiers.push({
        label: `抗戰意志 (${state.stats.warWill})`,
        valueText: pct(1 + willMod),
        tone: willMod > 0 ? 'pos' : 'neg',
      });
    }
  }

  const ratio = effAtk / Math.max(effDef, 1);
  const artyShock = Math.max(0, (attacker.artillery - defender.artillery) * 1.35);
  const defOrgResist = 1 - defender.commander.orgBonus;

  const expectedDefHpLoss = clamp(Math.round(13 * Math.pow(ratio, 0.85)), 2, 46);
  const expectedDefOrgLoss = clamp(
    Math.round((17 * Math.pow(ratio, 0.88) + artyShock) * defOrgResist),
    4,
    55
  );
  const expectedAtkHpLoss = clamp(Math.round(11 * Math.pow(1 / ratio, 0.85)), 2, 42);
  const expectedAtkOrgLoss = clamp(
    Math.round(13 * Math.pow(1 / ratio, 0.8) * (1 - attacker.commander.orgBonus)),
    4,
    46
  );

  const defenderWillRetreat =
    defender.hp - expectedDefHpLoss > 0 && defender.org - expectedDefOrgLoss <= 0;

  let verdictLabel = '勢均力敵';
  let verdictTone: CombatPreviewResult['verdictTone'] = 'even';
  if (ratio >= 1.35) {
    verdictLabel = '顯著優勢';
    verdictTone = 'advantage';
  } else if (ratio >= 1.08) {
    verdictLabel = '小幅佔優';
    verdictTone = 'advantage';
  } else if (ratio >= 0.82) {
    verdictLabel = '慘烈拉鋸';
    verdictTone = 'even';
  } else if (ratio >= 0.62) {
    verdictLabel = '冒險強攻';
    verdictTone = 'risky';
  } else {
    verdictLabel = '極度不利';
    verdictTone = 'disadvantage';
  }

  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    fromNodeId: attacker.nodeId,
    toNodeId: defender.nodeId,
    effAtk: Math.round(effAtk * 10) / 10,
    effDef: Math.round(effDef * 10) / 10,
    ratio: Math.round(ratio * 100) / 100,
    expectedDefHpLoss,
    expectedDefOrgLoss,
    expectedAtkHpLoss,
    expectedAtkOrgLoss,
    defenderWillRetreat,
    defenderEncircled,
    crossesRiver,
    flankCount,
    atkModifiers,
    defModifiers,
    verdictLabel,
    verdictTone,
    ammoCost: attacker.side === 'ROC' ? 8 : 0,
  };
}
