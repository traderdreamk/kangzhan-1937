import React from 'react';
import { Check, ScrollText, X } from 'lucide-react';
import { POLICY_CARDS, POLICY_SLOT_META } from '../data/policies';
import { GameState, PolicySlot } from '../types/game';

interface PolicyModalProps {
  state: GameState;
  onEquip: (slot: PolicySlot, policyId: string) => void;
  onClose: () => void;
}

const SLOTS: PolicySlot[] = ['military', 'domestic', 'diplomacy'];

export const PolicyModal: React.FC<PolicyModalProps> = ({ state, onEquip, onClose }) => {
  const locked = state.policyCooldown > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel rounded-lg w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-2 border-brass-dark"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="dark-command-bar text-parchment-50 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ScrollText className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-serif font-bold text-lg tracking-wider">
                軍事委員會・統帥部政策卡槽
              </h2>
              <p className="text-xs text-parchment-300">
                每個槽位可裝備 1 張方針（每張皆有代價，類似《文明帝國6》政體政策）。
                {locked ? (
                  <span className="ml-1.5 text-amber-300 font-semibold">
                    目前冷卻中：尚餘 {state.policyCooldown} 回合可再度調整
                  </span>
                ) : (
                  <span className="ml-1.5 text-emerald-300 font-semibold">
                    本回合可調整（切換後冷卻 2 回合）
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/15 text-parchment-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {SLOTS.map((slot) => {
            const meta = POLICY_SLOT_META[slot];
            const cards = POLICY_CARDS.filter((c) => c.slot === slot);
            const activeId = state.activePolicies[slot];

            return (
              <section key={slot}>
                <div className="flex items-center gap-2 mb-2.5">
                  <span
                    className="w-3 h-3 rounded-sm inline-block"
                    style={{ backgroundColor: meta.color }}
                  />
                  <h3 className="font-serif font-bold text-base text-ink-900">{meta.name}</h3>
                  <span className="text-xs text-ink-600">— {meta.hint}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {cards.map((card) => {
                    const isActive = card.id === activeId;
                    return (
                      <button
                        key={card.id}
                        disabled={isActive || locked}
                        onClick={() => onEquip(slot, card.id)}
                        className={`text-left rounded-md p-3.5 border-2 transition flex flex-col justify-between ${
                          isActive
                            ? 'bg-amber-50 border-brass shadow-md'
                            : locked
                            ? 'bg-parchment-100/70 border-parchment-300 opacity-60 cursor-not-allowed'
                            : 'bg-parchment-50 border-parchment-300 hover:border-ink-700 hover:bg-white cursor-pointer'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[10px] font-medium text-ink-500">
                                {card.subtitle}
                              </div>
                              <div className="font-serif font-bold text-sm text-ink-900 mt-0.5">
                                {card.name}
                              </div>
                            </div>
                            {isActive && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-brass text-white px-1.5 py-0.5 rounded shrink-0">
                                <Check className="w-3 h-3" /> 施行中
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-ink-700 mt-1.5 leading-relaxed">
                            {card.description}
                          </p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-parchment-300 space-y-1 text-[11px]">
                          {card.pros.map((p, i) => (
                            <div key={i} className="text-emerald-800 font-medium">
                              ＋ {p}
                            </div>
                          ))}
                          {card.cons.map((c, i) => (
                            <div key={i} className="text-rose-800">
                              － {c}
                            </div>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
