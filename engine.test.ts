import { describe, expect, it } from 'vitest';
import { EVENT_MAP } from '../data/events';
import { calculateCombatPreview } from '../engine/combat';
import { computeReachableMoves, getAttackableUnitIds } from '../engine/movement';
import { createInitialState, endTurn, gameReducer } from '../engine/reducer';
import { computeAllSupply } from '../engine/supply';

describe('山河鐵血 1937 核心引擎測試', () => {
  it('初始狀態包含 18 據點、9 支國軍與 5 支日軍，且觸發七七事變', () => {
    const s = createInitialState();
    expect(Object.keys(s.nodes)).toHaveLength(18);
    const roc = Object.values(s.units).filter((u) => u.side === 'ROC');
    const ija = Object.values(s.units).filter((u) => u.side === 'IJA');
    expect(roc).toHaveLength(9);
    expect(ija).toHaveLength(5);
    expect(s.pendingEventId).toBe('evt_lugouqiao');
    // 確保無兩支部隊重疊於同一據點
    const occupied = new Set(Object.values(s.units).map((u) => u.nodeId));
    expect(occupied.size).toBe(14);
  });

  it('補給線 Dijkstra 正確計算且豐台於 T1 有兵站保底、T7 未連通時歸零', () => {
    const s = createInitialState();
    expect(s.supply.ROC.baoding.value).toBe(100);
    expect(s.supply.ROC.zhangjiakou.value).toBe(100);
    expect(s.supply.ROC.wanping.value).toBeGreaterThan(50);
    expect(s.supply.IJA.fengtai.value).toBe(65);

    const t7Supply = computeAllSupply(s.nodes, s.edges, s.units, s.activePolicies, 7);
    expect(t7Supply.IJA.fengtai.value).toBe(0);
  });

  it('移動與 ZOC 規則：第132師可沿鐵路調動，第219團可攻擊豐台日軍', () => {
    const s = createInitialState();
    const moves132 = computeReachableMoves(s.units.roc_132, s.nodes, s.edges, s.units);
    expect(moves132.liangxiang).toBeDefined();
    expect(moves132.baoding).toBeDefined();

    const targets219 = getAttackableUnitIds(s.units.roc_219, s.edges, s.units);
    expect(targets219).toContain('ija_1r');
  });

  it('開戰前戰損預覽：能正確計算地形、掘壕與包夾修正', () => {
    const s = createInitialState();
    const preview = calculateCombatPreview(s, s.units.roc_219, s.units.ija_1r);
    expect(preview).not.toBeNull();
    expect(preview!.flankCount).toBeGreaterThanOrEqual(2); // 北平、南苑、涿州、廊坊友軍相鄰豐台
    expect(preview!.expectedDefHpLoss).toBeGreaterThan(0);
    expect(preview!.expectedAtkHpLoss).toBeGreaterThan(0);
  });

  it('政策卡切換後進入 2 回合冷卻，並即時反映鐵路補給加成', () => {
    let s = createInitialState();
    s = gameReducer(s, { type: 'RESOLVE_EVENT', eventId: 'evt_lugouqiao', choiceId: 'firm_stand' });
    const beforeTianjin = s.supply.ROC.tianjin.value;
    s = gameReducer(s, { type: 'EQUIP_POLICY', slot: 'military', policyId: 'mil_rail_logistics' });
    expect(s.policyCooldown).toBe(2);
    expect(s.supply.ROC.tianjin.value).toBeGreaterThanOrEqual(beforeTianjin);
    // 冷卻中不可再換
    s = gameReducer(s, { type: 'EQUIP_POLICY', slot: 'military', policyId: 'mil_night_raid' });
    expect(s.activePolicies.military).toBe('mil_rail_logistics');
  });

  it('20 回合完整壓力測試（全自動處理事件＋日軍 AI 推進）無崩潰且正常結算評級', () => {
    let s = createInitialState();
    for (let i = 0; i < 25; i++) {
      if (s.pendingEventId) {
        const evt = EVENT_MAP[s.pendingEventId];
        s = gameReducer(s, {
          type: 'RESOLVE_EVENT',
          eventId: evt.id,
          choiceId: evt.choices[0].id,
        });
      }
      if (s.victory) break;

      // 模擬玩家簡單防守：讓所有可行動國軍掘壕
      for (const u of Object.values(s.units)) {
        if (u.side === 'ROC' && u.mp > 0 && u.entrenchment < 3) {
          s = gameReducer(s, { type: 'FORTIFY_UNIT', unitId: u.id });
        }
      }

      s = endTurn(s, true);
    }

    expect(s.victory).not.toBeNull();
    expect(['S', 'A', 'B', 'C', 'D']).toContain(s.victory!.grade);
    expect(s.metrics.battlesFought).toBeGreaterThan(0);
    expect(s.stats.cpi).toBeGreaterThanOrEqual(95);
    expect(Number.isNaN(s.stats.money)).toBe(false);
  });
});
