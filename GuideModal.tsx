import React, { useState } from 'react';
import { BookOpen, X } from 'lucide-react';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'civ6' | 'formulas' | 'roadmap'>('civ6');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel rounded-lg w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl border-2 border-brass-dark"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dark-command-bar text-parchment-50 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-300" />
            <h2 className="font-serif font-bold text-lg">軍令手冊・公式與開發藍圖</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/15 text-parchment-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-parchment-300 bg-parchment-200 text-xs font-bold">
          <button
            onClick={() => setTab('civ6')}
            className={`py-2.5 border-b-2 cursor-pointer ${
              tab === 'civ6' ? 'border-roc bg-parchment-50 text-roc' : 'border-transparent text-ink-700'
            }`}
          >
            快速上手（文明6對照）
          </button>
          <button
            onClick={() => setTab('formulas')}
            className={`py-2.5 border-b-2 cursor-pointer ${
              tab === 'formulas' ? 'border-roc bg-parchment-50 text-roc' : 'border-transparent text-ink-700'
            }`}
          >
            透明戰鬥與補給公式
          </button>
          <button
            onClick={() => setTab('roadmap')}
            className={`py-2.5 border-b-2 cursor-pointer ${
              tab === 'roadmap' ? 'border-roc bg-parchment-50 text-roc' : 'border-transparent text-ink-700'
            }`}
          >
            八年抗戰開發路線圖
          </button>
        </div>

        <div className="p-5 overflow-y-auto text-xs leading-relaxed text-ink-800 space-y-4">
          {tab === 'civ6' && (
            <>
              <p>
                如果你玩過《文明帝國6》，你只需要 30 秒就能上手《山河鐵血 1937》：
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  ['點擊部隊 → 藍圈移動／紅圈攻擊', '跟文明6一樣！滑鼠停在紅圈敵軍上會先顯示完整「戰損預覽卡」，不滿意可以不要打。'],
                  ['駐紮掘壕（Fortify）', '像文明6的駐守回防：每級防禦 +14%，最高 3 級（+42%），並回復組織度 +6。'],
                  ['雙血條：HP 與 ORG', '新增的 HOI4 核心概念！綠條是人數，藍條是士氣／組織度。藍條歸零就會被迫後撤；若無退路（被包圍）會遭重創。'],
                  ['控制區（ZOC）與跨河', '走進敵軍相鄰據點會吃掉剩餘行動點；跨越永定河／海河進攻會受 -22% 懲罰。'],
                  ['統帥部政策卡槽', '點上方「政策卡」按鈕，像文明6政體卡槽一樣搭配軍事／內政／外交 3 張卡，但每張都有代價。'],
                  ['補給網視圖', '點地圖左上角「補給網」查看藍／紅補給線。日軍豐台駐軍初期僅靠有限存糧彈支撐，第 7 回合起若未打通廊坊將斷補！'],
                ].map(([t, d], i) => (
                  <div key={i} className="bg-parchment-50 border border-parchment-300 rounded p-3">
                    <div className="font-bold text-ink-900 mb-1">{t}</div>
                    <div className="text-ink-700">{d}</div>
                  </div>
                ))}
              </div>
              <div className="bg-amber-100/80 border border-brass/50 rounded p-3">
                <strong>生存心法：</strong>
                初期（第 1–4 回合）日軍兵力少但火力強，可趁機集結包夾或搶挖工事；第 5–12 回合關東軍與日本本土師團會陸續增援，必要時別死撐孤城，把主力沿鐵路撤往<strong>南口險關</strong>與<strong>保定</strong>保存戰力。
              </div>
            </>
          )}

          {tab === 'formulas' && (
            <div className="space-y-3">
              <div className="bg-parchment-50 border border-parchment-300 rounded p-3">
                <div className="font-bold text-ink-900 mb-1">1. 補給衰減（Dijkstra 最優路徑）</div>
                <p>
                  自補給源（國軍：保定、張家口；日軍：塘沽、密雲）沿己方據點傳導：鐵路 <code>-10/站</code>（政策可降至 <code>-6</code>）、公路 <code>-20/站</code>、山道 <code>-30/站</code>、焦土破壞路線額外 <code>-18</code>。豐台日軍於第 1–6 回合享有戰前條約兵站存量保底（T1–4 為 65%、T5–6 為 48%）。
                </p>
              </div>
              <div className="bg-parchment-50 border border-parchment-300 rounded p-3">
                <div className="font-bold text-ink-900 mb-1">2. 戰鬥戰力比</div>
                <p>
                  雙方戰力分別乘上兵力係數、組織度係數、裝備齊裝率、補給乘數（0.35–1.0）、經驗與將領特質。攻方另計跨河（<code>×0.78</code>）、多面包夾（每額外相鄰友軍 <code>+12%</code>）、重砲差；守方另計地形（古城 <code>×1.35</code>、都市 <code>×1.30</code>、險關 <code>×1.50</code>）、掘壕（每級 <code>+14%</code>）與被包圍無退路懲罰（<code>×0.78</code>）。
                </p>
              </div>
              <div className="bg-parchment-50 border border-parchment-300 rounded p-3">
                <div className="font-bold text-ink-900 mb-1">3. 法幣與 CPI 通膨</div>
                <p>
                  若國庫法幣跌破 0，中央銀行會自動加印法幣補足赤字並推升 CPI。CPI 超過 120／160／220 時，補員費用分別升為 <code>×1.20</code>／<code>×1.45</code>／<code>×1.80</code>，高通膨並會每回合侵蝕抗戰意志與派系協調度。
                </p>
              </div>
              <p className="text-[11px] text-ink-600">
                完整公式文件請見專案原始碼內 <code>docs/PARAMETERS.md</code>。
              </p>
            </div>
          )}

          {tab === 'roadmap' && (
            <div className="space-y-2.5">
              {[
                ['v0.1.0（目前）', '序章〈盧溝橋與平津危機〉18 據點、核心兵棋引擎、補給網、政策卡、通膨與 8 個史實事件。', true],
                ['v0.2.0', '相鄰友軍一鍵換位、手動工兵爆破鐵路、可視化國策樹、空軍支援係數、第二劇本〈淞滬會戰〉。', false],
                ['v0.3.0', '80+ 據點全國地圖、長江水運與五大鐵路幹線、戰區司令部、兵工廠內遷系統。', false],
                ['v0.4.0', '八大派系獨立忠誠面板、敵後游擊區與國共摩擦值、五大外援通道（含滇緬公路與駝峰航線）。', false],
                ['v0.5.0', '1937–1945 八年完整大戰役（每回合 1 旬），連動 1941 太平洋戰爭與美援飛虎隊。', false],
                ['v1.0.0', '內建 JSON 劇本編輯器、歷史將領百科、難度分級與多語系支援。', false],
              ].map(([ver, desc, done], i) => (
                <div
                  key={i}
                  className={`flex gap-3 p-2.5 rounded border ${
                    done
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-parchment-50 border-parchment-300'
                  }`}
                >
                  <div className="font-mono font-bold text-ink-900 w-28 shrink-0">{ver as string}</div>
                  <div className="text-ink-700">{desc as string}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
