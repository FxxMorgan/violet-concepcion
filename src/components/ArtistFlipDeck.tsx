import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";
import { ArtistEvent, formatCLP } from "@/data/events";

interface ArtistFlipDeckProps {
  events: ArtistEvent[];
  onSelectTickets: (event: ArtistEvent) => void;
}

export function ArtistFlipDeck({
  events,
  onSelectTickets,
}: ArtistFlipDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(0);
  const activeIndexRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  activeIndexRef.current = activeIndex;

  // Reset index when filter results change
  useEffect(() => {
    setActiveIndex(0);
  }, [events]);

  const count = events.length;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Native non-passive wheel listener: scroll down -> next artist, scroll up -> prev artist.
  // At the first/last artist, releases scroll naturally so the user can continue browsing the page.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || count <= 1) return;

    const onWheel = (e: WheelEvent) => {
      // Ignore horizontal trackpad gestures or tiny jitter
      if (Math.abs(e.deltaY) < 8 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }

      const idx = activeIndexRef.current;
      const goingDown = e.deltaY > 0;
      const goingUp = e.deltaY < 0;

      // Release page scroll at boundaries so the user is never trapped
      if ((goingDown && idx >= count - 1) || (goingUp && idx <= 0)) {
        return;
      }

      e.preventDefault();

      const now = performance.now();
      if (now - wheelLockRef.current < 360) return;
      wheelLockRef.current = now;

      if (goingDown) {
        setActiveIndex((prev) => Math.min(count - 1, prev + 1));
      } else if (goingUp) {
        setActiveIndex((prev) => Math.max(0, prev - 1));
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [count]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      goPrev();
    }
  };

  if (count === 0) return null;

  const activeEvent = events[activeIndex] ?? events[0];
  const prevIndex = (activeIndex - 1 + count) % count;

  const getRelativeOffset = (idx: number): number => {
    if (count === 1) return 0;
    if (idx === activeIndex) return 0;
    if (idx === prevIndex && activeIndex > 0) return -1;
    if (idx === prevIndex && activeIndex === 0 && count > 1) return count - 1;
    return (idx - activeIndex + count) % count;
  };

  return (
    <div
      className="mx-auto max-w-[1040px] outline-none"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Mazo 3D de artistas en Concepción. Usa la rueda del mouse, desliza o presiona las flechas para cambiar de artista."
    >
      {/* Controls + Quick Artist Index Strip — Ubicado ARRIBA del mazo para que nunca sea tapado por el volteo 3D */}
      <div className="mb-4 flex flex-col gap-3.5 rounded-2xl border border-[#E3DDF2] bg-white p-3.5 shadow-2xs sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={count <= 1}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] text-[#0F172A] transition-colors hover:border-[#5B3FD9] hover:bg-[#F6F4FC] hover:text-[#5B3FD9] disabled:opacity-40"
            aria-label="Artista anterior"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={count <= 1}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] text-[#0F172A] transition-colors hover:border-[#5B3FD9] hover:bg-[#F6F4FC] hover:text-[#5B3FD9] disabled:opacity-40"
            aria-label="Siguiente artista"
          >
            <ArrowRight className="size-4" />
          </button>
          <div className="min-w-0 pl-0.5">
            <p className="truncate text-xs font-semibold text-[#0F172A]">
              {activeEvent.artist} · {activeEvent.venue}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-[#64748B]">
              <Clock className="size-3 shrink-0 text-[#5B3FD9]" />
              <span className="hidden sm:inline">
                Usa el scroll arriba/abajo o haz clic para voltear el mazo
              </span>
              <span className="sm:hidden">
                Desliza lateralmente o toca para voltear
              </span>
            </p>
          </div>
        </div>

        {/* Direct artist jump tabs */}
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:justify-end sm:pb-0">
          {events.map((ev, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`shrink-0 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#5B3FD9] bg-[#5B3FD9] text-white"
                    : "border-[#E3DDF2] bg-[#FAF9FC] text-[#475569] hover:border-[#5B3FD9]/50 hover:text-[#0F172A]"
                }`}
              >
                {ev.artist.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Rolodex / Flip-Deck Stage */}
      <div
        ref={stageRef}
        className="relative mx-auto w-full select-none pt-10 pb-72 sm:pt-16 sm:pb-56"
        style={{ perspective: "1550px" }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          // Horizontal swipe on mobile flips cards without fighting vertical page scroll
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) goNext();
            else goPrev();
          }
        }}
      >
        {/* Subtle studio floor shadow beneath the deck */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] bottom-12 left-[8%] h-14 rounded-3xl bg-[#2E1D7A]/10 blur-2xl"
        />

        {/* Card Stack Container (taller on mobile for zero clipping) */}
        <div
          className="relative mx-auto h-[535px] w-full max-w-[820px] sm:h-[440px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {events.map((ev, idx) => {
            const rel = getRelativeOffset(idx);
            const isFront = rel === 0;
            const isFlipped = rel === -1;
            const isQueued = rel > 0;
            const maxVisibleQueue = 4;
            const hiddenInBack = rel > maxVisibleQueue;

            let transform = "";
            let opacity = 1;
            let zIndex = 10;
            let pointerEvents: "auto" | "none" = "none";

            if (isFront) {
              transform = "translate3d(0, 0px, 0px) rotateX(0deg) scale(1)";
              opacity = 1;
              zIndex = 30;
              pointerEvents = "auto";
            } else if (isFlipped) {
              transform =
                "translate3d(0, 2px, 16px) rotateX(-114deg) scale(0.99)";
              opacity = 0.94;
              zIndex = 35;
              pointerEvents = "auto";
            } else if (isQueued) {
              const depth = Math.min(rel, maxVisibleQueue + 1);
              const translateY = -depth * 14;
              const translateZ = -depth * 52;
              const scale = 1 - depth * 0.032;
              transform = `translate3d(0, ${translateY}px, ${translateZ}px) rotateX(0deg) scale(${scale})`;
              opacity = hiddenInBack ? 0 : Math.max(0.45, 1 - depth * 0.14);
              zIndex = 25 - depth;
              pointerEvents = rel === 1 ? "auto" : "none";
            }

            const lowStock = ev.remainingTickets <= 20;

            return (
              <div
                key={ev.id}
                onClick={() => {
                  if (isFlipped) goPrev();
                  else if (rel === 1) goNext();
                }}
                style={{
                  transform,
                  opacity,
                  zIndex,
                  pointerEvents,
                  transformOrigin: "50% 100%",
                  transformStyle: "preserve-3d",
                  transition:
                    "transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease",
                }}
                className={`absolute inset-0 rounded-3xl border border-[#DDD5F2] bg-white shadow-[0_24px_54px_-22px_rgba(46,29,122,0.28)] ${
                  isFlipped || rel === 1 ? "cursor-pointer" : ""
                }`}
              >
                <div
                  className={`flex h-full w-full flex-col overflow-hidden rounded-3xl sm:flex-row ${
                    isFlipped ? "brightness-[0.94]" : ""
                  }`}
                >
                  {/* Left / Top: Editorial Artist Portrait */}
                  <div
                    onClick={(e) => {
                      if (isFront) {
                        e.stopPropagation();
                        goNext();
                      }
                    }}
                    className={`violet-media-target relative h-52 w-full shrink-0 overflow-hidden bg-[#F4F1FA] sm:h-full sm:w-[44%] ${
                      isFront ? "cursor-pointer" : ""
                    }`}
                  >
                    <img
                      src={ev.image}
                      alt={`Retrato editorial de ${ev.artist}`}
                      className="h-full w-full object-cover object-[center_22%] transition-transform duration-700 hover:scale-[1.03]"
                      draggable={false}
                    />
                    {/* Date block */}
                    <div className="absolute top-3.5 left-3.5 rounded-xl border border-[#E3DDF2] bg-white/95 px-3 py-1.5 backdrop-blur-xs sm:top-4 sm:left-4">
                      <p className="font-display text-base leading-none font-semibold text-[#0F172A] tabular-nums sm:text-lg">
                        {ev.dayNumber}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5B3FD9]">
                        {ev.monthShort}
                      </p>
                    </div>
                  </div>

                  {/* Right / Bottom: Artist-First Editorial Details */}
                  <div className="flex flex-1 flex-col justify-between bg-white p-4 sm:p-8">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B3FD9]">
                          {ev.category} · {ev.origin}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-[#64748B] tabular-nums">
                          {String(idx + 1).padStart(2, "0")} /{" "}
                          {String(count).padStart(2, "0")}
                        </span>
                      </div>

                      <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#0F172A] sm:mt-2 sm:text-4xl">
                        {ev.artist}
                      </h3>
                      <p className="mt-0.5 font-display text-sm font-medium text-[#5B3FD9] sm:mt-1 sm:text-base">
                        {ev.showTitle}
                      </p>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#475569] sm:mt-3 sm:line-clamp-3 sm:text-sm">
                        {ev.bio}
                      </p>

                      {/* Venue & Time */}
                      <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-3 text-xs sm:mt-4 sm:gap-3 sm:p-3.5">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 text-[#64748B]">
                            <MapPin className="size-3.5 shrink-0 text-[#5B3FD9]" />
                            Recinto
                          </p>
                          <p className="mt-0.5 truncate font-semibold text-[#0F172A]">
                            {ev.venue}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 text-[#64748B]">
                            <Calendar className="size-3.5 shrink-0 text-[#5B3FD9]" />
                            Horario
                          </p>
                          <p className="mt-0.5 truncate font-semibold text-[#0F172A] tabular-nums">
                            {ev.weekday} · {ev.showTime}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer CTA inside front card */}
                    <div className="mt-3.5 flex items-center justify-between gap-2.5 border-t border-[#E3DDF2] pt-3.5 sm:mt-5 sm:pt-4">
                      <div>
                        <p className="text-[11px] font-medium text-[#64748B]">
                          {lowStock ? (
                            <span className="font-semibold text-[#B45309]">
                              Últimas {ev.remainingTickets}
                            </span>
                          ) : (
                            <span>Desde</span>
                          )}
                        </p>
                        <p className="font-display text-lg font-semibold text-[#0F172A] tabular-nums sm:text-xl">
                          {formatCLP(ev.priceFrom)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            goNext();
                          }}
                          className="hidden cursor-pointer items-center gap-1 rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] px-3.5 py-2.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#5B3FD9] hover:text-[#5B3FD9] sm:inline-flex"
                        >
                          Siguiente
                          <ArrowRight className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTickets(ev);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#5B3FD9] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#4A30BE]"
                        >
                          Comprar entradas
                          <ArrowUpRight className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
