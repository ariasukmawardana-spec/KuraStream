import {useEffect, useRef, useState} from 'react';
import {Bookmark, Home, LayoutGrid, MessageCircle, Search, User} from 'lucide-react';
import type {ActiveRoute, PrimaryTab} from '../types/anime';

interface FloatingBottomNavProps {
  activeTab?: PrimaryTab;
  onNavigate: (route: ActiveRoute) => void;
}

const NAV_ITEMS: Array<{id: PrimaryTab; label: string; Icon: typeof Home}> = [
  {id: 'beranda', label: 'Beranda', Icon: Home},
  {id: 'katalog', label: 'Katalog', Icon: LayoutGrid},
  {id: 'chat', label: 'Chat', Icon: MessageCircle},
  {id: 'koleksi', label: 'Koleksi', Icon: Bookmark},
  {id: 'profil', label: 'Profil', Icon: User},
];

export function FloatingBottomNav({activeTab = 'beranda', onNavigate}: FloatingBottomNavProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab),
  );

  const [isDragging, setIsDragging] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [dragIndexFloat, setDragIndexFloat] = useState<number>(activeIdx);
  const [velocity, setVelocity] = useState(0);
  const [bubblePulse, setBubblePulse] = useState(false);
  const pointerStartX = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const didDrag = useRef(false);
  const velocityResetTimer = useRef<number | null>(null);
  const pulseTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isDragging) {
      setDragIndexFloat(activeIdx);
    }
  }, [activeIdx, isDragging]);

  // Auto-collapse bar into a tight icon-only pill when scrolling down
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY;
        if (y < 48) {
          setIsCompact(false);
        } else if (delta > 8) {
          setIsCompact(true);
        } else if (delta < -8) {
          setIsCompact(false);
        }
        lastY = y;
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (velocityResetTimer.current) window.clearTimeout(velocityResetTimer.current);
      if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
    };
  }, []);

  const computeFloatIndex = (clientX: number): number => {
    const el = containerRef.current;
    if (!el) return activeIdx;
    const rect = el.getBoundingClientRect();
    const innerWidth = Math.max(1, rect.width - 8);
    const relX = Math.max(0, Math.min(innerWidth, clientX - rect.left - 4));
    const slotWidth = innerWidth / NAV_ITEMS.length;
    const raw = relX / slotWidth - 0.5;
    return Math.max(0, Math.min(NAV_ITEMS.length - 1, raw));
  };

  const triggerBubblePop = () => {
    setBubblePulse(true);
    if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setBubblePulse(false), 360);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartX.current = e.clientX;
    lastX.current = e.clientX;
    lastTime.current = performance.now();
    didDrag.current = false;
    setVelocity(0);
    setIsDragging(true);
    setDragIndexFloat(computeFloatIndex(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastTime.current);
    const dx = e.clientX - lastX.current;
    const instantVel = Math.max(-1.6, Math.min(1.6, (dx / dt) * 1.4));
    lastX.current = e.clientX;
    lastTime.current = now;
    setVelocity(instantVel);

    if (velocityResetTimer.current) window.clearTimeout(velocityResetTimer.current);
    velocityResetTimer.current = window.setTimeout(() => setVelocity(0), 90);

    if (Math.abs(e.clientX - pointerStartX.current) > 6) {
      didDrag.current = true;
    }
    setDragIndexFloat(computeFloatIndex(e.clientX));
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const finalFloat = computeFloatIndex(e.clientX);
    const targetIdx = Math.max(0, Math.min(NAV_ITEMS.length - 1, Math.round(finalFloat)));
    setIsDragging(false);
    setVelocity(0);
    setDragIndexFloat(targetIdx);
    triggerBubblePop();
    const targetTab = NAV_ITEMS[targetIdx];
    if (targetTab && targetTab.id !== activeTab) {
      onNavigate({name: 'tabs', tab: targetTab.id});
    }
  };

  const previewIdx = Math.round(dragIndexFloat);
  const speed = Math.min(1, Math.abs(velocity));
  const dir = velocity >= 0 ? 1 : -1;
  const bubbleScaleX = isDragging ? 1.14 + speed * 0.22 : bubblePulse ? 1.08 : 1;
  const bubbleScaleY = isDragging ? 1.24 - speed * 0.14 : bubblePulse ? 0.94 : 1;
  const bubbleSkewX = isDragging ? -velocity * 7 : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center justify-center px-4 pb-3 pt-2">
      <div
        className={`pointer-events-auto flex w-full items-center gap-2 transition-[max-width] duration-300 ease-out ${
          isCompact ? 'max-w-[292px]' : 'max-w-md'
        }`}
      >
        {/* Draggable Liquid Glass Capsule */}
        <nav
          ref={containerRef}
          aria-label="Navigasi Utama"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className={`liquid-glass-pill relative grid flex-1 cursor-grab touch-none select-none grid-cols-5 items-center rounded-full transition-all duration-300 ease-out active:cursor-grabbing ${
            isCompact ? 'p-0.5' : 'p-1'
          }`}
        >
          {/* Trailing micro-bubbles when sliding fast */}
          {isDragging && (
            <>
              <span
                aria-hidden="true"
                style={{
                  width: '13px',
                  height: '13px',
                  left: `calc(${((dragIndexFloat + 0.5) / NAV_ITEMS.length) * 100}% - ${dir * (22 + speed * 12)}px)`,
                  top: '50%',
                  opacity: Math.max(0.2, speed * 0.85),
                  transform: `translate(-50%, -50%) scale(${0.65 + speed * 0.5})`,
                }}
                className="pointer-events-none absolute z-[1] rounded-full border border-white/60 bg-[radial-gradient(circle_at_30%_28%,rgba(255,255,255,0.85),rgba(255,255,255,0.16)_65%,rgba(249,115,22,0.22))] shadow-[0_3px_10px_rgba(255,255,255,0.2)]"
              />
              <span
                aria-hidden="true"
                style={{
                  width: '8px',
                  height: '8px',
                  left: `calc(${((dragIndexFloat + 0.5) / NAV_ITEMS.length) * 100}% - ${dir * (35 + speed * 16)}px)`,
                  top: '36%',
                  opacity: Math.max(0.12, speed * 0.65),
                  transform: `translate(-50%, -50%) scale(${0.5 + speed * 0.4})`,
                }}
                className="pointer-events-none absolute z-[1] rounded-full border border-white/50 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.85),rgba(56,189,248,0.22)_75%)]"
              />
            </>
          )}

          {/* Elastic Liquid Glass Bubble / Droplet Lens */}
          <div
            aria-hidden="true"
            style={{
              width: isCompact ? 'calc((100% - 4px) / 5)' : 'calc((100% - 8px) / 5)',
              transform: `translate3d(${dragIndexFloat * 100}%, 0, 0) scale(${bubbleScaleX}, ${bubbleScaleY}) skewX(${bubbleSkewX}deg)`,
              transition: isDragging
                ? 'transform 55ms cubic-bezier(0.22, 1, 0.36, 1)'
                : 'transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            className={`pointer-events-none absolute bottom-1 top-1 z-[2] rounded-full ${
              isCompact ? 'left-0.5 bottom-0.5 top-0.5' : 'left-1'
            } ${
              isDragging
                ? 'border border-white/75 bg-[radial-gradient(120%_90%_at_30%_15%,rgba(255,255,255,0.5)_0%,rgba(255,255,255,0.14)_45%,rgba(249,115,22,0.18)_78%,rgba(56,189,248,0.22)_100%)] shadow-[0_8px_22px_rgba(0,0,0,0.55),0_0_20px_rgba(251,146,60,0.4),inset_0_2px_3px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(249,115,22,0.28)]'
                : 'border border-white/45 bg-[radial-gradient(120%_95%_at_30%_16%,rgba(255,255,255,0.32)_0%,rgba(255,255,255,0.08)_52%,rgba(249,115,22,0.16)_100%)] shadow-[0_4px_14px_rgba(249,115,22,0.22),inset_0_1.5px_2px_rgba(255,255,255,0.7)]'
            }`}
          >
            <span
              className={`absolute left-[18%] right-[18%] top-[10%] h-[28%] rounded-full bg-gradient-to-b from-white/75 to-transparent ${
                isDragging ? 'opacity-100' : 'opacity-60'
              }`}
            />
          </div>

          {NAV_ITEMS.map(({id, label, Icon}, idx) => {
            const isHighlighted = isDragging ? previewIdx === idx : activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                onClick={() => {
                  if (!didDrag.current) {
                    triggerBubblePop();
                    onNavigate({name: 'tabs', tab: id});
                  }
                }}
                className={`relative z-10 flex flex-col items-center justify-center rounded-full transition-all duration-300 ease-out ${
                  isCompact ? 'min-h-[40px] py-1.5' : 'min-h-[46px] px-1 py-1'
                } ${isHighlighted ? 'text-orange-400' : 'text-zinc-300 hover:text-white'}`}
              >
                <Icon
                  className={`transition-transform duration-150 ${
                    isCompact ? 'h-[18px] w-[18px]' : 'h-[19px] w-[19px]'
                  } ${
                    isHighlighted
                      ? isDragging
                        ? 'scale-125 -translate-y-0.5 stroke-[2.4]'
                        : 'scale-110 stroke-[2.3]'
                      : 'stroke-[1.8]'
                  }`}
                />
                <span
                  className={`overflow-hidden text-[10px] font-semibold tracking-tight whitespace-nowrap transition-all duration-200 ease-out ${
                    isCompact
                      ? 'mt-0 max-h-0 opacity-0 scale-90'
                      : 'mt-0.5 max-h-4 opacity-100 scale-100'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Floating Liquid Glass Search Orb */}
        <button
          type="button"
          onClick={() => onNavigate({name: 'search'})}
          aria-label="Cari Anime"
          className={`liquid-glass-pill flex shrink-0 items-center justify-center rounded-full text-zinc-100 transition-all duration-300 ease-out hover:scale-105 active:scale-95 ${
            isCompact ? 'h-[44px] w-[44px]' : 'h-[54px] w-[54px]'
          }`}
        >
          <Search className={`text-orange-400 transition-all duration-300 ${isCompact ? 'h-4.5 w-4.5' : 'h-5 w-5'}`} />
        </button>
      </div>
    </div>
  );
}
