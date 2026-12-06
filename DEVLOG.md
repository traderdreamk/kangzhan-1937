# 開發日誌與跨對話接續狀態表（DEVLOG）

> 本檔案同時作為 AI 協作的「永久記憶檢查點」。未來若開啟新對話接續開發，只需附上專案 ZIP 與本檔 `STATUS BLOCK` 即可無縫銜接。

## CURRENT STATUS BLOCK

```yaml
project: kangzhan-1937
title: 山河鐵血 1937（暫定）
current_version: 0.1.0
last_updated: 2026-12-06
stack: React 18 + TypeScript 5.5 + Vite 5.4 + Tailwind 3.4 + Vitest 2.1
deploy_target: GitHub Pages (.github/workflows/deploy.yml, base='./')
core_design: Turn-based (Civ 6 UX) x Strategic Depth (HOI4 logistics/economy/politics)
playable_scenarios:
  - id: lugouqiao-1937
    name: 序章：盧溝橋與平津危機 (1937.07.07 – 1937.09.05)
    nodes: 18
    turns: 20 (3 days/turn) + endless mode
    events: 8
    policies: 9 (3 slots: military / domestic / diplomacy)
next_planned_milestone: v0.2.0
next_priorities:
  - 依玩家試玩 v0.1.0 回饋調整戰鬥難度、AI 侵略度與 UI 字體排版
  - 實裝相鄰友軍一鍵換位（Civ 6 風格）
  - 實裝鐵路手動焦土破壞／搶修機制
  - 擴充可視化國策樹與空軍支援參數
  - 評估銜接第二劇本：1937 淞滬會戰
known_limitations:
  - 單一據點目前僅容納 1 支部隊（v0.2 評估加入換位與預備隊欄位）
  - 地圖為 SVG 戰略示意座標，非真實地理 GIS 投影（v0.3 將引入精準地理輪廓）
  - 歷史數據含推估值，詳見 docs/HISTORICAL_NOTES.md
```

## 更新紀錄

### `v0.1.0` — 2026-12-06
- **創始發布**：建立完整開源專案架構、6 份核心企劃／技術文件、GitHub Pages 自動部署腳本。
- **引擎實作**：完成 `supply.ts`（Dijkstra 補給網）、`movement.ts`（MP + ZOC）、`combat.ts`（全明細戰損預覽與雙血條結算）、`economy.ts`（法幣／CPI 通膨／糧食／軍火）、`ai.ts`（目標權重制日軍 AI）、`reducer.ts`、`audio.ts`。
- **介面實作**：復古作戰室羊皮紙地圖、三種疊層切換、開戰前戰損預覽卡、政策卡槽視窗、歷史密電事件視窗、新手對照教學（文明 6 視角）、結算歷史評級與存讀檔系統。
- **自動化驗證**：通過 TypeScript 嚴格檢查、Vitest 引擎測試（含 20 回合 AI 自動對推模擬）與 Vite 正式建置。
