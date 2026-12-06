import React from 'react';
import { Radio } from 'lucide-react';
import { HistoricalEvent } from '../types/game';

interface EventModalProps {
  event: HistoricalEvent;
  onChoose: (eventId: string, choiceId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onChoose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-lg overflow-hidden shadow-2xl border-2 border-brass-dark bg-[#f4ebd6] text-ink-900">
        {/* 急電標頭 */}
        <div
          className={`px-5 py-3 text-parchment-50 flex items-center justify-between ${
            event.isUrgent
              ? 'bg-gradient-to-r from-[#6c1e18] to-[#3f1511]'
              : 'bg-gradient-to-r from-[#2c231a] to-[#1e1811]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs tracking-widest">
            <Radio className="w-4 h-4 text-amber-300" />
            <span className="font-mono">{event.sourceTag}</span>
          </div>
          <span className="font-serif text-xs px-2 py-0.5 rounded bg-black/30 border border-amber-200/30">
            {event.dateLabel}
          </span>
        </div>

        {/* 電文內容 */}
        <div className="p-6 space-y-4">
          <div className="border-b-2 border-double border-ink-700/40 pb-3">
            <h2 className="font-serif font-black text-2xl text-ink-900 tracking-wide">
              {event.title}
            </h2>
          </div>

          <p className="text-sm leading-7 text-ink-900 font-serif">{event.body}</p>

          <div className="bg-parchment-200/75 border-l-4 border-brass px-3.5 py-2 text-xs text-ink-700 leading-relaxed">
            <span className="font-bold text-ink-900">史實註記：</span>
            {event.historicalContext}
          </div>

          {/* 選項列表 */}
          <div className="space-y-2.5 pt-2">
            {event.choices.map((choice) => (
              <button
                key={choice.id}
                onClick={() => onChoose(event.id, choice.id)}
                className="w-full text-left p-3.5 rounded-md border-2 border-parchment-400 bg-parchment-50 hover:bg-white hover:border-roc transition shadow-sm group cursor-pointer"
              >
                <div className="font-serif font-bold text-sm text-ink-900 group-hover:text-roc transition">
                  ▸ {choice.label}
                </div>
                <div className="text-xs text-ink-700 mt-1">{choice.summary}</div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {choice.effectTags.map((tag, i) => {
                    const isNeg =
                      tag.includes('日軍增援') ||
                      tag.includes(' -') ||
                      (tag.includes('CPI +') && !tag.includes('-'));
                    const isPos = tag.includes('增援：中央') || tag.includes('增援：第53') || (tag.includes(' +') && !isNeg);
                    return (
                      <span
                        key={i}
                        className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                          isNeg
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : isPos
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-parchment-200 text-ink-800 border-parchment-400'
                        }`}
                      >
                        {tag}
                      </span>
                    );
                  })}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
