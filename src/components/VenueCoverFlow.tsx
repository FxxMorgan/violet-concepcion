import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MapPin, Users } from "lucide-react";
import { LocalVenue } from "@/data/events";

interface VenueCoverFlowProps {
  venues: LocalVenue[];
  onSelectVenue: (venueName: string) => void;
}

/** Minimal architectural venue silhouette per sala (clean geometric Violet + White) */
function VenueArt({ index, accent }: { index: number; accent: string }) {
  const variant = index % 6;
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle architectural grid lines */}
      <line x1="0" y1="126" x2="260" y2="126" stroke={accent} strokeOpacity="0.16" />
      <line x1="24" y1="20" x2="236" y2="20" stroke={accent} strokeOpacity="0.08" />

      {variant === 0 && (
        /* Teatro Biobío — cantilevered riverside hall */
        <g>
          <rect x="44" y="48" width="172" height="78" rx="10" fill={accent} fillOpacity="0.10" stroke={accent} strokeWidth="2" />
          <path d="M44 74H216" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
          <rect x="64" y="88" width="38" height="38" rx="4" fill={accent} fillOpacity="0.22" />
          <rect x="112" y="88" width="38" height="38" rx="4" fill={accent} fillOpacity="0.14" />
          <rect x="160" y="88" width="38" height="38" rx="4" fill={accent} fillOpacity="0.22" />
          <path d="M24 138C64 130 110 144 156 135C194 128 220 138 238 134" stroke={accent} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {variant === 1 && (
        /* Casa de Salud — historic mansion arches */
        <g>
          <rect x="52" y="44" width="156" height="82" rx="10" fill={accent} fillOpacity="0.09" stroke={accent} strokeWidth="2" />
          <path d="M76 126V82C76 73 84 66 93 66C102 66 110 73 110 82V126" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.8" />
          <path d="M150 126V82C150 73 158 66 167 66C176 66 184 73 184 82V126" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.8" />
          <rect x="122" y="66" width="16" height="28" rx="4" fill={accent} fillOpacity="0.32" />
        </g>
      )}
      {variant === 2 && (
        /* La Bodeguita de Nicanor — intimate stage spotlight & acoustic waves */
        <g>
          <rect x="58" y="42" width="144" height="84" rx="12" fill={accent} fillOpacity="0.09" stroke={accent} strokeWidth="2" />
          <path d="M130 42L84 126H176L130 42Z" fill={accent} fillOpacity="0.14" />
          <rect x="124" y="76" width="12" height="24" rx="5" fill={accent} />
          <line x1="130" y1="100" x2="130" y2="126" stroke={accent} strokeWidth="2.5" />
          <path d="M98 72C92 80 92 92 98 100" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.5" />
          <path d="M162 72C168 80 168 92 162 100" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.5" />
        </g>
      )}
      {variant === 3 && (
        /* Teatro UdeC — neoclassical colonnade */
        <g>
          <path d="M46 58L130 30L214 58H46Z" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <rect x="56" y="58" width="148" height="68" fill={accent} fillOpacity="0.07" stroke={accent} strokeWidth="2" />
          {[76, 102, 128, 154, 180].map((x) => (
            <rect key={x} x={x} y="66" width="8" height="60" rx="2" fill={accent} fillOpacity="0.28" />
          ))}
        </g>
      )}
      {variant === 4 && (
        /* Espacio Marina — contemporary pavilion waves */
        <g>
          <rect x="42" y="56" width="176" height="70" rx="14" fill={accent} fillOpacity="0.09" stroke={accent} strokeWidth="2" />
          <path d="M58 96C80 72 106 72 130 92C154 112 180 112 202 86" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M58 110C80 86 106 86 130 106C154 126 180 126 202 100" stroke={accent} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {variant === 5 && (
        /* Centro Cultural Biobío — acoustic chamber arches */
        <g>
          <rect x="64" y="42" width="132" height="84" rx="14" fill={accent} fillOpacity="0.1" stroke={accent} strokeWidth="2" />
          <rect x="82" y="58" width="96" height="52" rx="8" fill="#FFFFFF" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M100 94L118 72L134 88L148 76L162 94" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

export function VenueCoverFlow({ venues, onSelectVenue }: VenueCoverFlowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0); // live drag delta in px
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const draggedRef = useRef(false);
  const wheelLockRef = useRef(0);
  const activeIndexRef = useRef(0);

  activeIndexRef.current = activeIndex;
  const count = venues.length;

  const stepTo = useCallback(
    (next: number) => {
      setActiveIndex(Math.max(0, Math.min(count - 1, next)));
    },
    [count]
  );

  // Mouse wheel scroll (up/down or horizontal) rotates Cover Flow; releases cleanly at edges
  useEffect(() => {
    const el = stageRef.current;
    if (!el || count <= 1) return;

    const onWheel = (e: WheelEvent) => {
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 8) return;

      const idx = activeIndexRef.current;
      const forward = delta > 0;
      const backward = delta < 0;

      if ((forward && idx >= count - 1) || (backward && idx <= 0)) {
        return; // release natural page scroll at boundaries
      }

      e.preventDefault();

      const now = performance.now();
      if (now - wheelLockRef.current < 300) return;
      wheelLockRef.current = now;

      if (forward) {
        setActiveIndex((prev) => Math.min(count - 1, prev + 1));
      } else {
        setActiveIndex((prev) => Math.max(0, prev - 1));
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [count]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow clicking buttons inside cards normally
    if ((e.target as HTMLElement).closest("button[data-venue-cta]")) return;
    dragStartXRef.current = e.clientX;
    draggedRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) draggedRef.current = true;
    setDragOffset(dx);
  };

  const onPointerEnd = () => {
    if (dragStartXRef.current === null) return;
    const dx = dragOffset;
    dragStartXRef.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (Math.abs(dx) > 45) {
      const steps = Math.max(1, Math.round(Math.abs(dx) / 180));
      if (dx < 0) stepTo(activeIndex + steps);
      else stepTo(activeIndex - steps);
    }
  };

  const activeVenue = venues[activeIndex] ?? venues[0];
  // Fractional continuous index while dragging by hand
  const virtualIndex = activeIndex - dragOffset / 240;

  return (
    <div className="space-y-6">
      {/* 3D Cover Flow Stage (Light mode Violet + White) */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            stepTo(activeIndex + 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            stepTo(activeIndex - 1);
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{ perspective: "1200px", touchAction: "pan-y" }}
        className={`relative overflow-hidden rounded-3xl border border-[#E3DDF2] bg-[#F6F4FC] px-4 py-10 outline-none select-none sm:py-14 ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        aria-label="Carrusel 3D Cover Flow de salas en Concepción. Arrastra o usa la rueda del mouse para explorar."
      >
        {/* Subtle center spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-96 -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-[#5B3FD9]/10 blur-3xl"
        />

        {/* Cover Flow 3D Track */}
        <div
          className="relative mx-auto flex h-[340px] w-full items-center justify-center sm:h-[370px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {venues.map((venue, idx) => {
            const offset = idx - virtualIndex;
            const absOffset = Math.abs(offset);
            const isCenter = Math.round(virtualIndex) === idx;

            if (absOffset > 3.5) return null;

            const clamped = Math.max(-1, Math.min(1, offset));
            const rotateY = -clamped * 46;
            const translateX =
              offset * 145 + (offset === 0 ? 0 : Math.sign(offset) * 58);
            const translateZ = -absOffset * 95;
            const scale = isCenter ? 1 : Math.max(0.76, 0.9 - absOffset * 0.05);
            const opacity = Math.max(0.25, 1 - absOffset * 0.24);
            const zIndex = 40 - Math.round(absOffset * 10);

            return (
              <div
                key={venue.name}
                onClick={() => {
                  if (draggedRef.current) return;
                  if (!isCenter) stepTo(idx);
                }}
                style={{
                  transform: `translate3d(${translateX}px, 0px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  background: venue.surface,
                  transition: isDragging
                    ? "none"
                    : "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease",
                }}
                className={`absolute flex h-[320px] w-[268px] flex-col justify-between overflow-hidden rounded-3xl border bg-white p-5 shadow-[0_24px_48px_-20px_rgba(46,29,122,0.28)] sm:h-[345px] sm:w-[320px] sm:p-6 ${
                  isCenter
                    ? "border-[#5B3FD9]/45"
                    : "cursor-pointer border-[#DDD5F2]"
                }`}
              >
                {/* Top metadata */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold uppercase tracking-[0.12em] text-[#5B3FD9]">
                    {venue.area}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#64748B]">
                    <Users className="size-3 text-[#5B3FD9]" />
                    {venue.capacity.replace(" personas", "")}
                  </span>
                </div>

                {/* Bespoke architectural venue illustration */}
                <div className="my-2 h-28 w-full overflow-hidden rounded-2xl border border-[#E3DDF2]/80 bg-white/80 sm:h-32">
                  <VenueArt index={idx} accent={venue.accent} />
                </div>

                {/* Venue title + address + CTA */}
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
                    {venue.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                    {venue.vibe}
                  </p>
                  <p className="mt-2 flex items-center gap-1 truncate text-[11px] text-[#64748B]">
                    <MapPin className="size-3 shrink-0 text-[#5B3FD9]" />
                    {venue.address}
                  </p>

                  {isCenter && (
                    <button
                      type="button"
                      data-venue-cta="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectVenue(venue.name);
                      }}
                      className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#5B3FD9] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#4A30BE]"
                    >
                      Ver fechas en {venue.name}
                      <ArrowRight className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean Cover Flow Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => stepTo(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] bg-white text-[#0F172A] transition-colors hover:border-[#5B3FD9] hover:bg-[#F6F4FC] hover:text-[#5B3FD9] disabled:opacity-40"
            aria-label="Sala anterior"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => stepTo(activeIndex + 1)}
            disabled={activeIndex === count - 1}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] bg-white text-[#0F172A] transition-colors hover:border-[#5B3FD9] hover:bg-[#F6F4FC] hover:text-[#5B3FD9] disabled:opacity-40"
            aria-label="Siguiente sala"
          >
            <ArrowRight className="size-4" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0F172A]">
              {activeVenue.name}
            </p>
            <p className="text-xs text-[#64748B]">
              Arrastra con la mano o usa el scroll del mouse para girar las salas
            </p>
          </div>
        </div>

        {/* Direct venue selector tabs (rounded, zero pills) */}
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:justify-end sm:pb-0">
          {venues.map((v, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={v.name}
                type="button"
                onClick={() => stepTo(idx)}
                className={`shrink-0 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#5B3FD9] bg-[#5B3FD9] text-white"
                    : "border-[#E3DDF2] bg-white text-[#475569] hover:border-[#5B3FD9]/50 hover:text-[#0F172A]"
                }`}
              >
                {v.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
