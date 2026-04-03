import React, { useCallback, useMemo, useRef, useState } from 'react';
import marketIcon from '../../assets/icons/market.svg';

const formatNumber = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return String(value ?? '');
  }
  return numeric.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

const DEFAULT_PAGES = [
  [
    { name: 'NIFTY', subtitle: 'NIFTY', changePct: 0.73, price: 25853.25 },
    { name: 'SENSEX', subtitle: 'SENSEX', changePct: 0.52, price: 85612.1 },
    { name: 'BANKNIFTY', subtitle: 'BANKNIFTY', changePct: -0.18, price: 48210.55 },
  ],
  [
    { name: 'FINNIFTY', subtitle: 'FINNIFTY', changePct: 0.31, price: 22145.9 },
    { name: 'MIDCAP', subtitle: 'MIDCAP', changePct: 1.02, price: 13045.4 },
    { name: 'SMALLCAP', subtitle: 'SMALLCAP', changePct: 0.41, price: 16422.75 },
  ],
];

import { useTheme } from '../../Context/ThemeContext';

const MarketsWidget = ({ title = 'Markets', pages = DEFAULT_PAGES, onSeeMarket, indicatorCount = 5 }) => {
  const scrollRef = useRef(null);
  const [activePage, setActivePage] = useState(0);
  const { theme: selectedTheme } = useTheme();

  const safePages = useMemo(() => {
    if (!Array.isArray(pages) || pages.length === 0) {
      return DEFAULT_PAGES;
    }
    return pages;
  }, [pages]);

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const width = container.clientWidth;
    if (!width) return;
    const index = Math.round(container.scrollLeft / width);
    setActivePage(Math.min(Math.max(index, 0), safePages.length - 1));
  }, [safePages.length]);

  return (
    <section
      className={`w-full max-w-[340px] rounded-[22px] border shadow-lg mx-auto overflow-hidden transition-colors duration-200 ${selectedTheme === 'light' ? 'bg-white border-black/10 text-black shadow-black/5' : 'bg-[#050505] border-white/10 text-white shadow-black/40'}`}
    >
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-3">
          <div className={`flex h-7 w-7 items-center justify-center ${selectedTheme === 'light' ? 'invert' : ''}`}>
            <img src={marketIcon} alt="Market" className="h-[22px] w-[22px]" />
          </div>
          <div className="text-[22px] font-semibold tracking-wide">{title}</div>
        </div>

        <button type="button" className={`flex h-8 w-8 items-center justify-center rounded-full transition ${selectedTheme === 'light' ? 'hover:bg-black/5' : 'hover:bg-white/5'}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 12H6.01" stroke={selectedTheme === 'light' ? "black" : "white"} strokeWidth="3" strokeLinecap="round" />
            <path d="M12 12H12.01" stroke={selectedTheme === 'light' ? "black" : "white"} strokeWidth="3" strokeLinecap="round" />
            <path d="M18 12H18.01" stroke={selectedTheme === 'light' ? "black" : "white"} strokeWidth="3" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="px-5 pb-4 pt-4">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
        >
          {safePages.map((cards, pageIndex) => (
            <div key={pageIndex} className="shrink-0 w-full snap-center">
              <div className="flex flex-col gap-4">
                {cards.map((entry) => {
                  const change = Number(entry.changePct);
                  const isPositive = Number.isFinite(change) ? change >= 0 : true;
                  const changeLabel = Number.isFinite(change)
                    ? `${isPositive ? '+' : ''}${change.toFixed(2)}%`
                    : String(entry.changePct ?? '');

                  return (
                    <div
                      key={`${entry.name}-${entry.subtitle}`}
                      className={`rounded-xl border px-4 py-1 transition-colors ${selectedTheme === 'light' ? 'border-black/5 bg-gray-50' : 'border-white/10 bg-[#1C1C1C]'}`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-[22px] font-bold leading-none">{entry.name}</div>
                          <div className={`mt-2 text-xs tracking-[0.25em] uppercase ${selectedTheme === 'light' ? 'text-black/50' : 'text-white/45'}`}>
                            {entry.subtitle}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className={`text-[22px] font-semibold ${isPositive ? 'text-[#00C805]' : 'text-[#FF4D4D]'}`}>
                            {changeLabel}
                          </div>
                          <div className={`mt-2 text-[15px] ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/90'}`}>{formatNumber(entry.price)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.max(1, indicatorCount) }).map((_, idx) => {
              // Size gradient: first dot largest, progressively smaller
              const sizes = ['w-3 h-3', 'w-2.5 h-2.5', 'w-2 h-2', 'w-1.5 h-1.5', 'w-1 h-1'];
              const sizeClass = sizes[Math.min(idx, sizes.length - 1)];
              const isActive = idx === activePage;

              return (
                <span
                  key={idx}
                  className={`rounded-full transition-all duration-300 ${sizeClass} ${isActive
                    ? (selectedTheme === 'light' ? 'bg-black' : 'bg-white')
                    : (selectedTheme === 'light' ? 'bg-black/30' : 'bg-white/30')
                    }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={onSeeMarket}
            className="text-[18px] font-medium text-[#4DA3FF] hover:text-[#7AB9FF] transition"
          >
            See market
          </button>
        </div>
      </div>
    </section>
  );
};

export default MarketsWidget;
