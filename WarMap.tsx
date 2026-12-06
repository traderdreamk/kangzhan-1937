import React, { useMemo, useRef, useState } from 'react';
import { Layers, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { FACTION_META, TERRAIN_DATA } from '../data/terrain';
import { ReachableNode } from '../engine/movement';
import { getSupplyTier } from '../engine/supply';
import { GameState, MapLayer, Unit } from '../types/game';

interface WarMapProps {
  state: GameState;
  reachable: Record<string, ReachableNode>;
  attackableIds: string[];
  hoveredEnemyId: string | null;
  onHoverEnemy: (unitId: string | null) => void;
  onClickNode: (nodeId: string) => void;
  onClickUnit: (unit: Unit) => void;
  onChangeLayer: (layer: MapLayer) => void;
}

const LAYER_OPTIONS: Array<{ id: MapLayer; label: string }> = [
  { id: 'terrain', label: '作戰地形' },
  { id: 'supply', label: '補給網' },
  { id: 'faction', label: '派系分布' },
];

export const WarMap: React.FC<WarMapProps> = ({
  state,
  reachable,
  attackableIds,
  hoveredEnemyId,
  onHoverEnemy,
  onClickNode,
  onClickUnit,
  onChangeLayer,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, moved: false });
  const containerRef = useRef<HTMLDivElement>(null);

  const unitsByNode = useMemo(() => {
    const map: Record<string, Unit> = {};
    for (const u of Object.values(state.units)) {
      if (u.hp > 0) map[u.nodeId] = u;
    }
    return map;
  }, [state.units]);

  const attackableSet = useMemo(() => new Set(attackableIds), [attackableIds]);
  const selectedUnit = state.selectedUnitId ? state.units[state.selectedUnitId] : null;

  // 在補給疊層高亮補給傳導樹連線
  const supplyEdgeSet = useMemo(() => {
    const roc = new Set<string>();
    const ija = new Set<string>();
    for (const [nid, info] of Object.entries(state.supply.ROC)) {
      if (info.parent && info.value > 0) {
        roc.add([nid, info.parent].sort().join('__'));
      }
    }
    for (const [nid, info] of Object.entries(state.supply.IJA)) {
      if (info.parent && info.value > 0) {
        ija.add([nid, info.parent].sort().join('__'));
      }
    }
    return { roc, ija };
  }, [state.supply]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((z) => Math.max(0.75, Math.min(2.1, Number((z * factor).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 4) {
      dragStartRef.current.moved = true;
    }
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 h-full overflow-hidden map-paper-bg select-none cursor-grab active:cursor-grabbing"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* 左上角：地圖疊層切換 */}
      <div
        className="absolute top-3 left-3 z-10 flex items-center gap-1 parchment-panel rounded-md p-1"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Layers className="w-3.5 h-3.5 text-ink-700 mx-1.5" />
        {LAYER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onChangeLayer(opt.id)}
            className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
              state.mapLayer === opt.id
                ? 'bg-ink-800 text-parchment-50 shadow-sm'
                : 'text-ink-700 hover:bg-parchment-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 右上角：縮放控制 */}
      <div
        className="absolute top-3 right-3 z-10 flex flex-col gap-1 parchment-panel rounded-md p-1"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setZoom((z) => Math.min(2.1, Number((z + 0.18).toFixed(2))))}
          className="p-1.5 rounded hover:bg-parchment-200 text-ink-800 cursor-pointer"
          title="放大地圖"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.18).toFixed(2))))}
          className="p-1.5 rounded hover:bg-parchment-200 text-ink-800 cursor-pointer"
          title="縮小地圖"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={resetView}
          className="p-1.5 rounded hover:bg-parchment-200 text-ink-800 cursor-pointer"
          title="重設視角"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 左下角：復古圖例 */}
      <div
        className="absolute bottom-3 left-3 z-10 parchment-panel rounded-md px-3 py-2 text-[11px] text-ink-800 hidden md:flex flex-wrap items-center gap-x-3 gap-y-1 max-w-[540px]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 h-1.5 border-y border-ink-800 bg-[repeating-linear-gradient(90deg,#2f261d_0_4px,#f5eedc_4px_8px)]" />
          鐵路幹線
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 h-0.5 bg-[#7b6244]" />
          公路
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 border-t-2 border-dashed border-[#8a5d3b]" />
          山道關隘
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-600/80" />
          跨河作戰(-22%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-roc" />
          國軍
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-ija" />
          日軍
        </span>
      </div>

      {/* SVG 向量作戰地圖 */}
      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: dragging ? 'none' : 'transform 120ms ease-out',
        }}
      >
        <svg
          viewBox="0 0 1080 680"
          className="w-full h-full max-w-[1320px] max-h-[840px] drop-shadow-sm"
        >
          <defs>
            {/* 復古經緯格線 */}
            <pattern id="mapGrid" width="90" height="90" patternUnits="userSpaceOnUse">
              <path
                d="M 90 0 L 0 0 0 90"
                fill="none"
                stroke="#8b7355"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
            </pattern>
            {/* 山脈斜線陰影 */}
            <pattern
              id="mountainHatch"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <line x1="0" y1="0" x2="0" y2="12" stroke="#6f5a3e" strokeOpacity="0.16" strokeWidth="1.5" />
            </pattern>
            {/* 攻擊箭頭標記 */}
            <marker
              id="attackArrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M 0 0 L 8 4 L 0 8 z" fill="#b91c1c" />
            </marker>
          </defs>

          {/* 羊皮紙邊框底 */}
          <rect x="12" y="12" width="1056" height="656" fill="#e6d9bc" stroke="#8c724c" strokeWidth="2.5" rx="4" />
          <rect x="20" y="20" width="1040" height="640" fill="url(#mapGrid)" stroke="#a88f68" strokeWidth="0.9" />

          {/* 燕山與太行山脈地形區 */}
          <path
            d="M 20 20 L 820 20 C 780 120, 680 155, 590 130 C 480 100, 390 120, 315 190 C 240 260, 175 290, 90 380 L 20 430 Z"
            fill="url(#mountainHatch)"
            stroke="#8a7250"
            strokeOpacity="0.22"
            strokeDasharray="6 4"
          />
          {/* 示意山峰筆觸 */}
          {[
            [180, 75],
            [245, 95],
            [330, 80],
            [435, 70],
            [595, 72],
            [755, 68],
            [115, 225],
            [170, 255],
            [80, 310],
          ].map(([mx, my], i) => (
            <path
              key={i}
              d={`M ${mx - 16} ${my + 10} L ${mx} ${my - 8} L ${mx + 16} ${my + 10}`}
              fill="none"
              stroke="#7e6645"
              strokeOpacity="0.34"
              strokeWidth="1.4"
            />
          ))}

          {/* 渤海灣海域 */}
          <path
            d="M 960 450 C 995 495, 1020 535, 1060 550 L 1060 660 L 875 660 C 900 625, 945 612, 992 595 C 972 560, 960 520, 945 480 Z"
            fill="#9cb6c0"
            fillOpacity="0.58"
            stroke="#547482"
            strokeWidth="1.5"
          />
          <text
            x="998"
            y="642"
            fontSize="14"
            fill="#2d4c59"
            fontFamily="Noto Serif TC, serif"
            letterSpacing="4"
            opacity="0.8"
          >
            渤海灣
          </text>

          {/* 區域浮水印 */}
          <text x="62" y="60" fontSize="13" fill="#6f5a3e" opacity="0.55" fontFamily="Noto Serif TC, serif" letterSpacing="4">
            察哈爾・燕山山脈
          </text>
          <text x="735" y="55" fontSize="12" fill="#6e1d18" opacity="0.6" fontFamily="Noto Serif TC, serif" letterSpacing="3">
            ▲ 關東軍熱河方向
          </text>
          <text x="415" y="618" fontSize="15" fill="#6f5a3e" opacity="0.4" fontFamily="Noto Serif TC, serif" letterSpacing="10">
            冀中平原
          </text>
          <text x="35" y="648" fontSize="11" fill="#473a2c" opacity="0.6" fontFamily="Noto Serif TC, serif">
            軍事委員會參謀本部・平津察保作戰示意圖（民國26年7月）
          </text>

          {/* 永定河 → 海河水系 */}
          <path
            d="M 75 65 C 165 135, 225 225, 268 305 C 292 350, 290 390, 342 435 C 430 495, 595 505, 760 535 C 845 552, 920 572, 1005 592"
            fill="none"
            stroke="#5c8496"
            strokeWidth="8"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />
          <path
            d="M 75 65 C 165 135, 225 225, 268 305 C 292 350, 290 390, 342 435 C 430 495, 595 505, 760 535 C 845 552, 920 572, 1005 592"
            fill="none"
            stroke="#3d6577"
            strokeWidth="1.6"
            strokeOpacity="0.7"
          />
          <text
            x="385"
            y="475"
            fontSize="11"
            fill="#2d5263"
            fontFamily="Noto Serif TC, serif"
            transform="rotate(14 385 475)"
            opacity="0.82"
          >
            永定河
          </text>
          <text
            x="875"
            y="562"
            fontSize="10"
            fill="#2d5263"
            fontFamily="Noto Serif TC, serif"
            opacity="0.85"
          >
            海河
          </text>

          {/* 北運河分支 */}
          <path
            d="M 672 195 C 720 275, 765 365, 800 485 C 810 515, 815 538, 822 552"
            fill="none"
            stroke="#5c8496"
            strokeWidth="4.5"
            strokeOpacity="0.38"
          />

          {/* 羅盤 */}
          <g transform="translate(998, 88)" opacity="0.65">
            <circle r="24" fill="none" stroke="#5c482f" strokeWidth="1.2" />
            <circle r="19" fill="none" stroke="#5c482f" strokeWidth="0.6" strokeDasharray="2 2" />
            <path d="M 0 -22 L 5 0 L 0 -5 L -5 0 Z" fill="#8d2b24" />
            <path d="M 0 22 L 5 0 L 0 5 L -5 0 Z" fill="#473a2c" />
            <text x="0" y="-28" textAnchor="middle" fontSize="11" fill="#2f261d" fontFamily="Noto Serif TC, serif" fontWeight="700">
              北
            </text>
          </g>

          {/* 交通連線（Edges） */}
          {state.edges.map((edge) => {
            const a = state.nodes[edge.from];
            const b = state.nodes[edge.to];
            if (!a || !b) return null;
            const pairKey = [edge.from, edge.to].sort().join('__');
            const isRocSup = state.mapLayer === 'supply' && supplyEdgeSet.roc.has(pairKey);
            const isIjaSup = state.mapLayer === 'supply' && supplyEdgeSet.ija.has(pairKey);
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;

            return (
              <g key={edge.id}>
                {edge.type === 'railway' ? (
                  <>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={edge.damaged ? '#7c2d12' : '#2f261d'}
                      strokeWidth="5.2"
                      strokeOpacity={state.mapLayer === 'supply' ? 0.3 : 0.85}
                    />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#f5eedc"
                      strokeWidth="2.6"
                      strokeDasharray="7 7"
                      strokeOpacity={state.mapLayer === 'supply' ? 0.45 : 0.95}
                    />
                  </>
                ) : edge.type === 'mountain_pass' ? (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#7b4e2d"
                    strokeWidth="2.4"
                    strokeDasharray="5 5"
                    strokeOpacity={state.mapLayer === 'supply' ? 0.3 : 0.72}
                  />
                ) : (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#786043"
                    strokeWidth="2.4"
                    strokeOpacity={state.mapLayer === 'supply' ? 0.25 : 0.65}
                  />
                )}

                {/* 補給網疊層高亮 */}
                {isRocSup && (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#2563eb"
                    strokeWidth="5.5"
                    strokeOpacity="0.72"
                    strokeLinecap="round"
                  />
                )}
                {isIjaSup && (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#b91c1c"
                    strokeWidth="5.5"
                    strokeOpacity="0.72"
                    strokeLinecap="round"
                  />
                )}

                {/* 跨河標記 */}
                {edge.crossesRiver && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <circle r="6.5" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
                    <path d="M -3.5 0 Q -1.5 -2.5, 0 0 T 3.5 0" fill="none" stroke="#0369a1" strokeWidth="1.2" />
                  </g>
                )}

                {/* 焦土破壞標記 */}
                {edge.damaged && (
                  <g transform={`translate(${midX + (edge.crossesRiver ? 11 : 0)}, ${midY})`}>
                    <circle r="7" fill="#7c2d12" stroke="#fef3c7" strokeWidth="1" />
                    <text textAnchor="middle" y="3.5" fontSize="9" fill="#fef3c7" fontWeight="700">
                      ✕
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 懸停攻擊預覽箭頭 */}
          {selectedUnit && hoveredEnemyId && state.units[hoveredEnemyId] && (
            <line
              x1={state.nodes[selectedUnit.nodeId].x}
              y1={state.nodes[selectedUnit.nodeId].y}
              x2={state.nodes[state.units[hoveredEnemyId].nodeId].x}
              y2={state.nodes[state.units[hoveredEnemyId].nodeId].y}
              stroke="#b91c1c"
              strokeWidth="4.5"
              strokeDasharray="8 5"
              markerEnd="url(#attackArrow)"
              opacity="0.92"
              pointerEvents="none"
            />
          )}

          {/* 據點圓盤與標籤 */}
          {Object.values(state.nodes).map((node) => {
            const isReachable = Boolean(reachable[node.id]);
            const isSelected = state.selectedNodeId === node.id;
            const unitHere = unitsByNode[node.id];
            const supVal = state.supply[node.controller][node.id]?.value ?? 0;
            const supTier = getSupplyTier(supVal);

            let nodeFill = node.controller === 'ROC' ? '#dce6f4' : '#f4d9d6';
            let nodeStroke = node.controller === 'ROC' ? '#284b7a' : '#8d2b24';

            if (state.mapLayer === 'supply') {
              nodeFill = supTier.color;
              nodeStroke = '#1f1913';
            } else if (state.mapLayer === 'faction' && unitHere) {
              nodeFill = FACTION_META[unitHere.faction].bg;
              nodeStroke = FACTION_META[unitHere.faction].color;
            }

            const baseR = node.vpValue >= 5 ? 20 : node.vpValue >= 3 ? 16 : 13;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragStartRef.current.moved) return;
                  onClickNode(node.id);
                }}
              >
                {/* 剛發生戰鬥的閃光波 */}
                {state.lastBattleFlashNodeId === node.id && (
                  <circle
                    r={baseR + 10}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="4"
                    className="animate-flash"
                  />
                )}

                {/* 可移動目標光環（像文明6藍色移動圈） */}
                {isReachable && (
                  <circle
                    r={baseR + 10}
                    fill="rgba(37, 99, 235, 0.16)"
                    stroke="#1d4ed8"
                    strokeWidth="2.8"
                    strokeDasharray="5 3"
                    className="animate-ring"
                  />
                )}

                {/* 選中節點外框 */}
                {isSelected && (
                  <circle
                    r={baseR + 6}
                    fill="none"
                    stroke="#b45309"
                    strokeWidth="2.4"
                  />
                )}

                {/* 補給源光暈 */}
                {node.supplySource && (
                  <circle
                    r={baseR + 4}
                    fill="none"
                    stroke={node.supplySource === 'ROC' ? '#1d4ed8' : '#991b1b'}
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                  />
                )}

                {/* 主圓盤 */}
                <circle
                  r={baseR}
                  fill={nodeFill}
                  stroke={nodeStroke}
                  strokeWidth={node.vpValue >= 4 ? 3 : 2}
                />

                {/* 地形/VP 小標 */}
                {state.mapLayer === 'supply' ? (
                  <text
                    textAnchor="middle"
                    y="4"
                    fontSize="10"
                    fontWeight="700"
                    fill="#fff"
                    fontFamily="monospace"
                  >
                    {supVal}
                  </text>
                ) : (
                  <text
                    textAnchor="middle"
                    y="4"
                    fontSize="9.5"
                    fontWeight="700"
                    fill={nodeStroke}
                  >
                    {node.supplySource ? '★' : node.terrain === 'mountain_pass' ? '▲' : node.vpValue >= 5 ? '◆' : '●'}
                  </text>
                )}

                {/* 可移動時顯示行動點消耗小標籤 */}
                {isReachable && (
                  <g transform="translate(0, -28)">
                    <rect x="-24" y="-9" width="48" height="16" rx="3" fill="#1d4ed8" />
                    <text textAnchor="middle" y="2.5" fontSize="9.5" fill="#fff" fontWeight="700">
                      {reachable[node.id].capturesEmptyEnemyNode ? '進佔' : `移 ${reachable[node.id].cost}`}
                    </text>
                  </g>
                )}

                {/* 地名標籤（固定在據點下方，加半透明羊皮紙底條防重疊） */}
                <g transform={`translate(0, ${unitHere ? 36 : baseR + 15})`}>
                  <rect
                    x={-(node.shortName.length * 7 + (node.supplySource ? 12 : 6))}
                    y="-10"
                    width={node.shortName.length * 14 + (node.supplySource ? 24 : 12)}
                    height="17"
                    rx="2"
                    fill="#f5eedc"
                    fillOpacity="0.88"
                    stroke={node.vpValue >= 4 ? '#9b7432' : '#c4b18f'}
                    strokeWidth={node.vpValue >= 4 ? 1 : 0.6}
                  />
                  <text
                    textAnchor="middle"
                    y="2.5"
                    fontSize={node.vpValue >= 5 ? '12.5' : '11'}
                    fontWeight={node.vpValue >= 4 ? '700' : '600'}
                    fill="#1f1913"
                    fontFamily="Noto Serif TC, serif"
                  >
                    {node.shortName}
                    {node.supplySource ? '⚓' : ''}
                  </text>
                </g>

                {/* 地形簡稱 tooltip (native title) */}
                <title>
                  {`${node.name}（${TERRAIN_DATA[node.terrain].name}｜防禦 ×${TERRAIN_DATA[node.terrain].defenseMult}｜補給 ${supVal}%｜戰略分 ${node.vpValue}）`}
                </title>
              </g>
            );
          })}

          {/* 部隊兵棋（Unit Counters） */}
          {Object.values(state.units).map((unit) => {
            if (unit.hp <= 0) return null;
            const node = state.nodes[unit.nodeId];
            if (!node) return null;

            const isSelected = state.selectedUnitId === unit.id;
            const isAttackable = attackableSet.has(unit.id);
            const isReadyRoc = unit.side === 'ROC' && unit.mp > 0 && !unit.hasAttacked;
            const factionColor =
              state.mapLayer === 'faction'
                ? FACTION_META[unit.faction].color
                : unit.side === 'ROC'
                ? '#244775'
                : '#8d2b24';

            const hpPct = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
            const orgPct = Math.max(0, Math.min(1, unit.org / unit.maxOrg));
            const lowSupply = unit.supply < 50;

            return (
              <g
                key={unit.id}
                transform={`translate(${node.x}, ${node.y - 6})`}
                className="cursor-pointer"
                onMouseEnter={() => {
                  if (isAttackable) onHoverEnemy(unit.id);
                }}
                onMouseLeave={() => {
                  if (hoveredEnemyId === unit.id) onHoverEnemy(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragStartRef.current.moved) return;
                  onClickUnit(unit);
                }}
              >
                {/* 可攻擊敵軍紅色瞄準光環 */}
                {isAttackable && (
                  <rect
                    x="-36"
                    y="-25"
                    width="72"
                    height="50"
                    rx="7"
                    fill="rgba(220, 38, 38, 0.22)"
                    stroke="#dc2626"
                    strokeWidth="3"
                    className="animate-ring"
                  />
                )}

                {/* 選中部隊金色光框 */}
                {isSelected && (
                  <rect
                    x="-33"
                    y="-22"
                    width="66"
                    height="44"
                    rx="5"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="3"
                  />
                )}

                {/* 兵棋陰影 */}
                <rect x="-27" y="-16" width="58" height="38" rx="4" fill="rgba(20,14,8,0.28)" />

                {/* 兵棋本體 */}
                <rect
                  x="-29"
                  y="-18"
                  width="58"
                  height="38"
                  rx="4"
                  fill={factionColor}
                  stroke={isReadyRoc ? '#fde68a' : '#e5d9be'}
                  strokeWidth={isReadyRoc ? 1.8 : 1.1}
                  opacity={unit.side === 'ROC' && unit.mp <= 0 && !isSelected ? 0.8 : 1}
                />

                {/* NATO 步兵/騎兵/機械化符號（左上角小框） */}
                <g transform="translate(-25, -14)">
                  <rect width="14" height="9" fill="rgba(255,255,255,0.16)" stroke="#f7f3e8" strokeWidth="0.7" />
                  {unit.category === 'cavalry' ? (
                    <line x1="0" y1="9" x2="14" y2="0" stroke="#f7f3e8" strokeWidth="0.9" />
                  ) : unit.category === 'mechanized' ? (
                    <>
                      <line x1="0" y1="0" x2="14" y2="9" stroke="#f7f3e8" strokeWidth="0.7" />
                      <line x1="14" y1="0" x2="0" y2="9" stroke="#f7f3e8" strokeWidth="0.7" />
                      <ellipse cx="7" cy="4.5" rx="4" ry="2.5" fill="none" stroke="#f7f3e8" strokeWidth="0.8" />
                    </>
                  ) : (
                    <>
                      <line x1="0" y1="0" x2="14" y2="9" stroke="#f7f3e8" strokeWidth="0.8" />
                      <line x1="14" y1="0" x2="0" y2="9" stroke="#f7f3e8" strokeWidth="0.8" />
                    </>
                  )}
                </g>

                {/* 掘壕等級小盾 */}
                {unit.entrenchment > 0 && (
                  <g transform="translate(16, -15)">
                    <rect x="-4" y="0" width="14" height="10" rx="2" fill="#1f1913" fillOpacity="0.65" />
                    <text x="3" y="8" textAnchor="middle" fontSize="8" fill="#fde68a" fontWeight="700">
                      壕{unit.entrenchment}
                    </text>
                  </g>
                )}

                {/* 番號文字 */}
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#fdfaf2"
                  fontFamily="Noto Sans TC, sans-serif"
                >
                  {unit.shortCode}
                </text>

                {/* 雙血條：HP（綠/橘/紅）+ ORG（淺藍/金） */}
                <rect x="-24" y="9" width="48" height="3.6" rx="1" fill="#1f1913" fillOpacity="0.65" />
                <rect
                  x="-24"
                  y="9"
                  width={48 * hpPct}
                  height="3.6"
                  rx="1"
                  fill={hpPct > 0.6 ? '#4ade80' : hpPct > 0.35 ? '#fbbf24' : '#f87171'}
                />
                <rect x="-24" y="14" width="48" height="3" rx="1" fill="#1f1913" fillOpacity="0.65" />
                <rect x="-24" y="14" width={48 * orgPct} height="3" rx="1" fill="#93c5fd" />

                {/* 尚可行動綠點提示（文明6風格） */}
                {isReadyRoc && (
                  <circle cx="-28" cy="-17" r="4" fill="#22c55e" stroke="#fff" strokeWidth="1" />
                )}

                {/* 低補給驚嘆號 */}
                {lowSupply && (
                  <g transform="translate(27, 13)">
                    <circle r="6" fill={unit.supply === 0 ? '#7f1d1d' : '#c2410c'} stroke="#fff" strokeWidth="1" />
                    <text textAnchor="middle" y="3.2" fontSize="8.5" fill="#fff" fontWeight="900">
                      !
                    </text>
                  </g>
                )}

                {/* 可攻擊標籤 */}
                {isAttackable && (
                  <g transform="translate(0, -28)">
                    <rect x="-20" y="-9" width="40" height="15" rx="3" fill="#b91c1c" />
                    <text textAnchor="middle" y="2" fontSize="9.5" fill="#fff" fontWeight="700">
                      ⚔ 攻擊
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
