# 技術架構書（ARCHITECTURE v0.1）

## 1. 核心設計原則：純引擎與介面分離

為了確保專案能從 `v0.1`（18 個據點）順利擴張到 `v1.0`（80–120 個全國據點、八年完整戰役）而不陷入混亂，程式碼嚴格切分為三層：

```
src/
├── types/       ← 強型別合約（不依賴任何實作）
├── data/        ← 純歷史資料（地圖、部隊、政策、事件、地形）
├── engine/      ← ★ 純 TypeScript 規則引擎（零 React / DOM 依賴）
├── components/  ← React 視覺元件（只負責渲染與派發動作）
└── __tests__/   ← Vitest 自動化測試與 AI 壓力模擬
```

**為什麼這樣分？**
- `src/engine/` 可以在 Node.js 裡瞬間跑完 100 局 AI 對打，用來驗證平衡性與抓 bug。
- 未來如果要幫地圖換成 Canvas / PixiJS 渲染，或加入手機版專屬介面，**規則引擎一行都不用改**。
- 歷史愛好者想改兵力、加事件，只需要碰 `src/data/`，不會弄壞遊戲邏輯。

## 2. 狀態管理與單向資料流

所有遊戲狀態集中在單一可序列化的 `GameState` 物件（定義於 `src/types/game.ts`）：
- **天然支援存讀檔**：`JSON.stringify(state)` 即可完整存入 `localStorage` 或匯出 `.json` 檔案。
- **版本遷移欄位**：`saveVersion: string` 讓未來改版能安全辨識舊存檔。
- **不可變更新**：所有操作透過 `src/engine/reducer.ts` 的純函式回傳新 `GameState`。

### 核心動作（GameAction）
- `SELECT_UNIT` / `SELECT_NODE`
- `MOVE_UNIT`
- `ATTACK_UNIT`
- `FORTIFY_UNIT`（駐紮掘壕）
- `REST_UNIT`（休整補員）
- `EQUIP_POLICY`（切換統帥部政策卡）
- `RESOLVE_EVENT`（回應歷史電文抉擇）
- `END_TURN`（依序執行：事件檢核 → 經濟通膨結算 → 補給重算 → 日軍 AI 行動 → 增援抵達 → 勝敗評級檢核）
- `SET_MAP_LAYER`（切換地形／補給網／派系視圖）
- `CONTINUE_ENDLESS` / `RESET_GAME` / `LOAD_STATE`

## 3. 地圖座標與渲染策略

- `v0.1` 使用**響應式 SVG 向量地圖**（`viewBox="0 0 1000 680"`），內建滑鼠滾輪縮放、拖曳平移與按鈕縮放。
- 優點：任何解析度（含 Retina 4K 螢幕）皆銳利清晰、DOM hover 事件精準、檔案極小。
- `v0.3` 擴張至 80+ 全國據點時，若同時顯示大量兵棋可無痛保持 SVG 分層快取或切換至 HTML5 Canvas 2D。

## 4. 自動化部署管線（GitHub Actions）

`.github/workflows/deploy.yml` 每次收到 `push`（或手動按 `Run workflow`）時依序執行：
1. 安裝相依套件（有 `package-lock.json` 用 `npm ci`，沒有則自動退回 `npm install`）。
2. 執行 `npm test`（確保引擎邏輯與 20 回合 AI 模擬全部通過）。
3. 執行 `npm run build`（`tsc` 型別檢查 + `vite build` 產出 `dist/`）。
4. 部署至 GitHub Pages（`vite.config.ts` 設 `base: './'`，不綁定 Repo 名稱）。

## 5. 新增劇本與模組的擴充方式

要新增《1937 淞滬會戰》或《1938 武漢會戰》，只需：
1. 在 `src/data/` 新增 `scenarioShanghai1937.ts`，實作 `ScenarioDefinition` 介面。
2. 補上對應事件陣列與初始部隊。
3. 在標題畫面劇本選單掛載即可共用 100% 引擎程式碼。
